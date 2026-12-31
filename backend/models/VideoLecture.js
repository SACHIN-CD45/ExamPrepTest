import mongoose from 'mongoose';

const videoLectureSchema = new mongoose.Schema({
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
  chapterName: { type: String, default: 'Chapter 1: Foundations', trim: true },
  subjectName: { type: String, default: '', trim: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  videoUrl: { type: String, required: true, trim: true },
  videoProvider: { type: String, enum: ['youtube', 'vimeo', 'mp4', 'hls'], default: 'youtube' },
  durationMinutes: { type: Number, default: 0, min: 0 },
  order: { type: Number, default: 1 },
  isFreePreview: { type: Boolean, default: false },
  notesPdfUrl: { type: String, default: '', trim: true },
  linkedTestId: { type: mongoose.Schema.Types.ObjectId, ref: 'Test', default: null },
  isPublished: { type: Boolean, default: true },
  viewsCount: { type: Number, default: 0 }
}, { timestamps: true });

videoLectureSchema.index({ courseId: 1, chapterName: 1, order: 1 });

export const VideoLecture = mongoose.model('VideoLecture', videoLectureSchema);
