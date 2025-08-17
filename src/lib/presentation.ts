import yaml from 'yaml';
import { marked } from 'marked';
import { Marp } from '@marp-team/marp-core';
import { PresentationSlide, setCurrentPresentation, currentPresentation } from './socketio';
import { NgrokService } from './ngrok';

export class PresentationService {
  private static marp = new Marp({
    html: true,
  });

  static parsePresentationFile(content: string): { slides: PresentationSlide[]; title?: string } {
    try {
      const slides: PresentationSlide[] = [];
      let globalTitle: string | undefined;

      // Split content by slide separators (---) on their own lines
      const parts = content.split(/^---\s*$/gm);
      
      for (let i = 0; i < parts.length; i++) {
        let part = parts[i].trim();
        if (!part) continue;

        let yamlContent = '';
        let markdownContent = '';
        
        const lines = part.split('\n');
        
        // Check if we have YAML frontmatter (lines before another --- or end of content)
        let yamlEndIndex = -1;
        let hasYaml = false;
        
        // Look for patterns that suggest YAML content (key: value pairs)
        for (let j = 0; j < Math.min(lines.length, 10); j++) {
          const line = lines[j].trim();
          if (line.includes(':') && !line.startsWith('#')) {
            hasYaml = true;
            break;
          }
        }
        
        if (hasYaml) {
          // Find the end of YAML content
          for (let j = 0; j < lines.length; j++) {
            const line = lines[j].trim();
            if (line === '---') {
              yamlEndIndex = j;
              break;
            }
            // If we hit a markdown header or other markdown content, stop
            if (line.startsWith('#') || line.startsWith('!') || line.startsWith('[')) {
              yamlEndIndex = j;
              break;
            }
          }
          
          if (yamlEndIndex > 0) {
            yamlContent = lines.slice(0, yamlEndIndex).join('\n').trim();
            markdownContent = lines.slice(yamlEndIndex + 1).join('\n').trim();
          } else {
            // Assume all YAML if no clear end
            yamlContent = part;
            markdownContent = '';
          }
        } else {
          // No YAML, all markdown
          markdownContent = part;
        }

        // Parse YAML frontmatter
        let frontmatter: any = {};
        if (yamlContent) {
          try {
            frontmatter = yaml.parse(yamlContent) || {};
          } catch (error) {
            console.error('Error parsing YAML frontmatter:', error);
            frontmatter = {};
          }
        }

        // Create slide object
        const slide: PresentationSlide = {
          id: slides.length,
          title: frontmatter.title || `Slide ${slides.length + 1}`,
          type: frontmatter.type || 'content',
          content: markdownContent,
          poll: frontmatter.poll,
          resultsFor: frontmatter.resultsFor
        };

        // Handle auto-generated poll content
        if (slide.type === 'poll' && slide.poll && !markdownContent) {
          slide.content = this.generatePollContent(slide.poll, slide.poll.id || `slide-${slides.length}`);
        }

        // Handle auto-generated results content
        if (slide.type === 'results' && slide.resultsFor && !markdownContent) {
          slide.content = this.generateResultsContent(slide.resultsFor);
        }

        slides.push(slide);

        // Extract global title from first slide if available
        if (i === 0 && frontmatter.title && !globalTitle) {
          globalTitle = frontmatter.title;
        }
      }

      return { slides, title: globalTitle };
    } catch (error) {
      console.error('Error parsing presentation file:', error);
      throw new Error('Failed to parse presentation file');
    }
  }

  private static generatePollContent(poll: any, pollId: string): string {
    const ngrokUrl = NgrokService.getUrl() || 'http://localhost:3000';
    const qrCodeUrl = `${ngrokUrl}/api/qr/${pollId}`;
    
    return `# ${poll.question}

Vote using your mobile device:

![QR Code](${qrCodeUrl})

**Options:**
${poll.options.map((option: string, index: number) => `${index + 1}. ${option}`).join('\n')}

Vote at: ${ngrokUrl}`;
  }

  private static generateResultsContent(resultsFor: string): string {
    return `# Poll Results

Results for poll: **${resultsFor}**

*Results will be displayed here in real-time during the presentation.*`;
  }

  static async loadPresentation(filename: string, content: string): Promise<{ slides: PresentationSlide[]; title?: string }> {
    try {
      const parsed = this.parsePresentationFile(content);
      
      // Update global presentation state
      setCurrentPresentation({
        slides: parsed.slides,
        currentSlideIndex: 0,
        filename: filename
      });
      
      return parsed;
    } catch (error) {
      console.error('Error loading presentation:', error);
      throw new Error('Failed to load presentation');
    }
  }

  static async renderSlideToHtml(slide: PresentationSlide): Promise<string> {
    try {
      // Replace QR code placeholders
      let content = slide.content;
      const ngrokUrl = NgrokService.getUrl() || 'http://localhost:3000';
      
      // Replace {{AUTO_POLL_QR}} placeholder
      content = content.replace(/\{\{AUTO_POLL_QR\}\}/g, `![QR Code](${ngrokUrl}/api/qr/${slide.poll?.id || `slide-${slide.id}`})`);
      
      // Convert markdown to HTML
      const html = await marked(content);
      
      return html;
    } catch (error) {
      console.error('Error rendering slide to HTML:', error);
      return '<p>Error rendering slide</p>';
    }
  }

  static renderPresentationToMarp(slides: PresentationSlide[]): string {
    try {
      const marpContent = slides.map(slide => {
        let slideContent = `---\n\n# ${slide.title}\n\n${slide.content}\n\n`;
        return slideContent;
      }).join('');

      const { html } = this.marp.render(marpContent);
      return html;
    } catch (error) {
      console.error('Error rendering presentation to Marp:', error);
      throw new Error('Failed to render presentation');
    }
  }

  static getCurrentSlide(): PresentationSlide | null {
    if (!currentPresentation || currentPresentation.slides.length === 0) {
      return null;
    }
    
    return currentPresentation.slides[currentPresentation.currentSlideIndex] || null;
  }

  static navigateSlide(direction: 'next' | 'previous'): { success: boolean; slide?: PresentationSlide; error?: string } {
    if (!currentPresentation) {
      return { success: false, error: 'No presentation loaded' };
    }

    const { slides, currentSlideIndex } = currentPresentation;
    let newIndex = currentSlideIndex;

    if (direction === 'next' && currentSlideIndex < slides.length - 1) {
      newIndex = currentSlideIndex + 1;
    } else if (direction === 'previous' && currentSlideIndex > 0) {
      newIndex = currentSlideIndex - 1;
    }

    if (newIndex !== currentSlideIndex) {
      currentPresentation.currentSlideIndex = newIndex;
      return { success: true, slide: slides[newIndex] };
    }

    return { success: false, error: 'Cannot navigate in that direction' };
  }
}