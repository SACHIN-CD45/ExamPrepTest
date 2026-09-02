import mongoose from 'mongoose';

const blogSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Blog title is required'],
    trim: true,
  },
  titleHi: {
    type: String,
    trim: true,
  },
  slug: {
    type: String,
    required: [true, 'Blog slug is required'],
    unique: true,
    trim: true,
    lowercase: true,
    index: true,
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    trim: true,
    default: 'Exam Strategy',
  },
  featuredImage: {
    type: String,
    default: '',
  },
  summary: {
    type: String,
    required: [true, 'Summary is required'],
    trim: true,
  },
  summaryHi: {
    type: String,
    trim: true,
  },
  content: {
    type: String,
    required: [true, 'Content is required'],
  },
  contentHi: {
    type: String,
  },
  author: {
    name: { type: String, default: 'Examlyn Editorial Board' },
    role: { type: String, default: 'Senior Exam Analyst' },
    avatar: { type: String, default: '' },
  },
  tags: [{
    type: String,
    trim: true,
  }],
  relatedExamName: {
    type: String,
    default: '',
  },
  relatedTestId: {
    type: String,
    default: '',
  },
  metaTitle: {
    type: String,
    trim: true,
  },
  metaDescription: {
    type: String,
    trim: true,
  },
  keywords: [{
    type: String,
    trim: true,
  }],
  schemaType: {
    type: String,
    enum: ['Article', 'FAQPage', 'NewsArticle'],
    default: 'Article',
  },
  viewsCount: {
    type: Number,
    default: 0,
  },
  readTimeMinutes: {
    type: Number,
    default: 4,
  },
  isPublished: {
    type: Boolean,
    default: true,
    index: true,
  },
  isFeatured: {
    type: Boolean,
    default: false,
  },
  publishedAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

// Auto-generate read time if not supplied
blogSchema.pre('save', function(next) {
  if (this.content && !this.readTimeMinutes) {
    const wordCount = this.content.split(/\s+/).length;
    this.readTimeMinutes = Math.max(2, Math.ceil(wordCount / 200));
  }
  next();
});

const Blog = mongoose.models.Blog || mongoose.model('Blog', blogSchema);
export default Blog;
