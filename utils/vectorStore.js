/**
 * Simple Vector Store Implementation
 * Uses cosine similarity for semantic search
 * In production, consider using a proper vector database like Pinecone, Weaviate, or Chroma
 */

class VectorStore {
  constructor() {
    this.documents = [];
    this.embeddings = [];
  }

  /**
   * Add a document to the vector store
   * @param {string} id - Document ID
   * @param {string} text - Document text
   * @param {Object} metadata - Additional metadata
   */
  async addDocument(id, text, metadata = {}) {
    // For simplicity, we're storing text chunks directly
    // In production, you'd generate embeddings using OpenAI or similar
    const chunks = this.chunkText(text, 500);
    
    chunks.forEach((chunk, index) => {
      this.documents.push({
        id: `${id}_chunk_${index}`,
        text: chunk,
        metadata: {
          ...metadata,
          documentId: id,
          chunkIndex: index
        }
      });
    });
  }

  /**
   * Search for relevant documents using keyword matching
   * In production, this would use actual vector embeddings and cosine similarity
   * @param {string} query - Search query
   * @param {number} topK - Number of results to return
   * @returns {Array} Relevant documents
   */
  async search(query, topK = 3) {
    if (this.documents.length === 0) {
      return [];
    }

    const queryTerms = this.tokenize(query.toLowerCase());
    
    // Score each document based on keyword matching
    const scored = this.documents.map(doc => {
      const docTerms = this.tokenize(doc.text.toLowerCase());
      const score = this.calculateSimilarity(queryTerms, docTerms);
      
      return {
        ...doc,
        score
      };
    });

    // Sort by score descending
    const sortedDocs = scored.sort((a, b) => b.score - a.score);

    // Text-similarity deduplication — removes chunks that share >70% token overlap.
    // This handles multiple admin uploads of the same file (different docIds, same text)
    // while still allowing multiple DIFFERENT chunks from the same document to be returned.
    const textDeduped = [];
    const seenTokenSets = [];
    for (const doc of sortedDocs) {
      const tokens = new Set(this.tokenize(doc.text.toLowerCase()));
      const isDuplicate = seenTokenSets.some(existing => {
        if (existing.size === 0 || tokens.size === 0) return false;
        const intersection = [...tokens].filter(t => existing.has(t)).length;
        const union = new Set([...tokens, ...existing]).size;
        return (intersection / union) > 0.7;
      });
      if (!isDuplicate) {
        seenTokenSets.push(tokens);
        textDeduped.push(doc);
      }
    }

    // Return top K with score > 0; fall back to top K broad results if none scored
    const matched = textDeduped.filter(doc => doc.score > 0).slice(0, topK);
    return matched.length > 0 ? matched : textDeduped.slice(0, topK);
  }

  /**
   * Calculate similarity between query and document terms
   * Simplified TF-IDF-like scoring
   * @param {Array} queryTerms - Query tokens
   * @param {Array} docTerms - Document tokens
   * @returns {number} Similarity score
   */
  calculateSimilarity(queryTerms, docTerms) {
    const docTermSet = new Set(docTerms);
    let matches = 0;
    let partialMatches = 0;

    queryTerms.forEach(term => {
      if (docTermSet.has(term)) {
        matches++;
      } else {
        // Check for partial matches (contains the term)
        const partialMatch = docTerms.some(docTerm => 
          docTerm.includes(term) || term.includes(docTerm)
        );
        if (partialMatch) {
          partialMatches += 0.5;
        }
      }
    });

    // Boost score if query terms appear in sequence
    const docText = docTerms.join(' ');
    const queryText = queryTerms.join(' ');
    const sequenceBoost = docText.includes(queryText) ? 2 : 0;

    return matches + partialMatches + sequenceBoost;
  }

  /**
   * Tokenize text into terms
   * @param {string} text - Text to tokenize
   * @returns {Array} Array of tokens
   */
  tokenize(text) {
    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(term => term.length > 2); // Filter out very short terms
  }

  /**
   * Chunk text into smaller pieces using paragraph boundaries.
   * Paragraph-based chunking preserves structured list content (e.g. course listings)
   * far better than sentence-based splitting which breaks abbreviations like "B.E."
   * @param {string} text - Text to chunk
   * @param {number} chunkSize - Soft max characters per chunk
   * @returns {Array} Array of text chunks
   */
  chunkText(text, chunkSize = 1000) {
    // Split on blank lines (handles both \n\n and \n \n from Windows \r\n sources)
    const paragraphs = text.split(/\n[ \t]*\n/).map(p => p.trim()).filter(p => p.length > 0);

    const chunks = [];
    let currentChunk = '';

    for (const para of paragraphs) {
      const candidate = currentChunk ? currentChunk + '\n\n' + para : para;
      if (candidate.length > chunkSize && currentChunk.length > 0) {
        chunks.push(currentChunk.trim());
        currentChunk = para;
      } else {
        currentChunk = candidate;
      }
    }

    if (currentChunk.length > 0) {
      chunks.push(currentChunk.trim());
    }

    return chunks.length > 0 ? chunks : [text];
  }

  /**
   * Remove a document from the vector store
   * @param {string} documentId - Document ID to remove
   */
  removeDocument(documentId) {
    this.documents = this.documents.filter(
      doc => doc.metadata.documentId !== documentId
    );
  }

  /**
   * Clear all documents
   */
  clear() {
    this.documents = [];
    this.embeddings = [];
  }

  /**
   * Get all document IDs
   * @returns {Array} Array of unique document IDs
   */
  getDocumentIds() {
    const ids = new Set();
    this.documents.forEach(doc => {
      if (doc.metadata.documentId) {
        ids.add(doc.metadata.documentId);
      }
    });
    return Array.from(ids);
  }

  /**
   * Get statistics about the vector store
   * @returns {Object} Statistics
   */
  getStats() {
    return {
      totalChunks: this.documents.length,
      uniqueDocuments: this.getDocumentIds().length
    };
  }
}

module.exports = new VectorStore();
