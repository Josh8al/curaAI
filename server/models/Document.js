const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    documentType: {
      type: String,
      enum: ['lab_report', 'prescription', 'doctor_note', 'other'],
      default: 'other',
    },
    documentDate: { type: Date, required: true }, 
    notes: { type: String, default: '' },
    fileName: { type: String, required: true },
    filePath: { type: String, required: true }, 
    ocrStatus: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed', 'skipped'],
      default: 'pending',
    },
    ocrText: { type: String, default: '' }, 
    extractedValues: { type: mongoose.Schema.Types.Mixed, default: {} }, 
    summary: { type: String, default: '' }, 
    embedding: { type: [Number], default: [] }, 
  },
  { timestamps: true } 
);

module.exports = mongoose.model('Document', documentSchema);
