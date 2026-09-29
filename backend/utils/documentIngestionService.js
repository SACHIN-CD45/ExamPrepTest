/**
 * Document Ingestion Service for Examlyn Academic Paper Digitizer
 * 
 * Unifies PDF text stream extraction, Tesseract OCR for scanned papers/images,
 * and Nougat-inspired academic grammar tokenization.
 */

import { PDFParse } from 'pdf-parse';
import Tesseract from 'tesseract.js';
import { digitizeAcademicPaper } from './nougatDigitizerEngine.js';

/**
 * Extracts plain & structured text from a PDF Buffer
 * @param {Buffer} pdfBuffer 
 * @returns {Promise<{ text: string, numPages: number }>}
 */
export async function extractTextFromPDF(pdfBuffer) {
  let parser = null;
  try {
    parser = new PDFParse({ data: pdfBuffer });
    await parser.load();
    const parsedText = await parser.getText();
    const info = await parser.getInfo().catch(() => ({}));
    
    // Normalize page markers and line wraps
    const cleanText = (typeof parsedText === 'string' ? parsedText : (parsedText?.text || ''))
      .replace(/Page\s+\d+\s+of\s+\d+/gi, '')
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');

    return {
      text: cleanText,
      numPages: info?.pages || 1
    };
  } catch (err) {
    console.error('[DocumentIngestion] PDFParse error:', err);
    throw new Error(`Failed to parse PDF document: ${err.message}`);
  } finally {
    if (parser && typeof parser.destroy === 'function') {
      try {
        await parser.destroy();
      } catch (e) {
        // Safe cleanup
      }
    }
  }
}

/**
 * Runs OCR on an image buffer using Tesseract.js (supports English + Hindi)
 * @param {Buffer} imageBuffer 
 * @param {string} lang e.g. 'eng+hin' or 'eng'
 * @returns {Promise<{ text: string, confidence: number }>}
 */
export async function extractTextFromImage(imageBuffer, lang = 'eng+hin') {
  try {
    // Attempt recognition with bilingual lang
    const result = await Tesseract.recognize(imageBuffer, lang, {
      errorHandler: (e) => console.warn('[Tesseract Warning]:', e)
    });
    return {
      text: result?.data?.text || '',
      confidence: result?.data?.confidence || 0
    };
  } catch (err) {
    console.warn(`[DocumentIngestion] Tesseract ${lang} failed, attempting english fallback:`, err.message);
    try {
      const fallback = await Tesseract.recognize(imageBuffer, 'eng');
      return {
        text: fallback?.data?.text || '',
        confidence: fallback?.data?.confidence || 0
      };
    } catch (fallbackErr) {
      throw new Error(`OCR processing failed: ${fallbackErr.message}`);
    }
  }
}

/**
 * High-Level Document Ingestion Pipeline
 * Accepts either:
 *  - rawText: string
 *  - fileBuffer: Buffer (PDF or Image)
 */
export async function ingestDocumentAndDigitize({
  fileBuffer = null,
  fileName = '',
  mimeType = '',
  rawText = '',
  defaultMarks = 2,
  defaultNegativeMarks = 0.50,
  targetSubject = 'General'
}) {
  let extractedContent = '';
  let ingestionType = 'raw_text';
  let pagesCount = 1;
  let ocrConfidence = null;

  if (rawText && typeof rawText === 'string' && rawText.trim().length > 0) {
    extractedContent = rawText;
    ingestionType = 'pasted_academic_text';
  } else if (fileBuffer) {
    const isPDF = mimeType.includes('pdf') || fileName.toLowerCase().endsWith('.pdf');
    const isImage = mimeType.startsWith('image/') || /\.(png|jpe?g|webp|bmp|tiff)$/i.test(fileName);

    if (isPDF) {
      ingestionType = 'pdf_stream_extraction';
      const pdfResult = await extractTextFromPDF(fileBuffer);
      extractedContent = pdfResult.text;
      pagesCount = pdfResult.numPages;

      // If PDF text is nearly empty, it might be a scanned image PDF
      if (extractedContent.trim().length < 50) {
        throw new Error('This PDF appears to contain scanned bitmap images rather than selectable text. Please upload page images directly or provide text.');
      }
    } else if (isImage) {
      ingestionType = 'tesseract_multimodal_ocr';
      const ocrResult = await extractTextFromImage(fileBuffer);
      extractedContent = ocrResult.text;
      ocrConfidence = ocrResult.confidence;
    } else {
      // Plain text or markdown file (.txt, .md)
      ingestionType = 'text_file_upload';
      extractedContent = fileBuffer.toString('utf-8');
    }
  } else {
    throw new Error('No document content or file provided for digitization');
  }

  // Run Nougat academic parsing engine
  const digitized = digitizeAcademicPaper(extractedContent, {
    defaultMarks,
    defaultNegativeMarks,
    targetSubject
  });

  return {
    ingestion: {
      type: ingestionType,
      fileName: fileName || 'academic_document',
      pagesCount,
      ocrConfidence,
      characterLength: extractedContent.length
    },
    meta: digitized.meta,
    questions: digitized.questions
  };
}
