const fs = require('fs').promises;
const pdf = require('pdf-parse');

class DocumentProcessor {
  /**
   * Process a document and extract its text content
   * @param {string} filepath - Path to the document
   * @param {string} mimetype - MIME type of the document
   * @returns {Promise<string>} Extracted text content
   */
  async processDocument(filepath, mimetype) {
    try {
      if (mimetype === 'application/pdf') {
        return await this.processPDF(filepath);
      } else if (mimetype === 'text/plain') {
        return await this.processTextFile(filepath);
      } else {
        throw new Error('Unsupported file type');
      }
    } catch (error) {
      console.error('Error processing document:', error);
      throw error;
    }
  }

  /**
   * Extract text from PDF file
   * @param {string} filepath - Path to PDF file
   * @returns {Promise<string>} Extracted text
   */
  async processPDF(filepath) {
    try {
      const dataBuffer = await fs.readFile(filepath);
      const data = await pdf(dataBuffer);
      return data.text;
    } catch (error) {
      console.error('Error processing PDF:', error);
      throw new Error('Failed to process PDF file');
    }
  }

  /**
   * Read text from plain text file
   * @param {string} filepath - Path to text file
   * @returns {Promise<string>} File content
   */
  async processTextFile(filepath) {
    try {
      const content = await fs.readFile(filepath, 'utf-8');
      return content;
    } catch (error) {
      console.error('Error reading text file:', error);
      throw new Error('Failed to read text file');
    }
  }

  /**
   * Clean and normalize extracted text
   * @param {string} text - Raw text
   * @returns {string} Cleaned text
   */
  cleanText(text) {
    return text
      .replace(/\r\n/g, '\n')           // normalize Windows CRLF to LF first
      .replace(/\r/g, '\n')             // normalize old-Mac CR to LF
      .replace(/[^\S\n]+/g, ' ')        // collapse horizontal whitespace (not newlines)
      .replace(/\n{3,}/g, '\n\n')      // collapse 3+ consecutive newlines to 2
      .trim();
  }

  /**
   * Split text into chunks for better processing
   * @param {string} text - Text to split
   * @param {number} chunkSize - Maximum characters per chunk
   * @returns {Array<string>} Array of text chunks
   */
  chunkText(text, chunkSize = 1000) {
    const chunks = [];
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
    
    let currentChunk = '';
    
    for (const sentence of sentences) {
      if ((currentChunk + sentence).length > chunkSize && currentChunk.length > 0) {
        chunks.push(currentChunk.trim());
        currentChunk = sentence;
      } else {
        currentChunk += sentence;
      }
    }
    
    if (currentChunk.length > 0) {
      chunks.push(currentChunk.trim());
    }
    
    return chunks;
  }
}

module.exports = new DocumentProcessor();
