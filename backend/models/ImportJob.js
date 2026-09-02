import mongoose from 'mongoose';

const importJobSchema = new mongoose.Schema({
  fileName: { type: String, required: true },
  totalRows: { type: Number, default: 0 },
  validRows: { type: Number, default: 0 },
  invalidRows: { type: Number, default: 0 },
  status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'completed' },
  errorReport: [{
    rowNumber: Number,
    field: String,
    message: String,
    rowData: Object
  }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export const ImportJob = mongoose.model('ImportJob', importJobSchema);
