import mongoose from 'mongoose';

const bookmarkSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true, 
    index: true 
  },
  questionId: { 
    type: String, 
    required: true,
    index: true 
  },
  subject: { 
    type: String, 
    default: 'General Studies' 
  },
  question: { 
    type: String, 
    required: true 
  },
  questionHi: { 
    type: String, 
    default: '' 
  },
  options: { 
    type: Array, 
    default: [] 
  },
  correctAnswer: { 
    type: mongoose.Schema.Types.Mixed 
  },
  explanation: { 
    type: String, 
    default: '' 
  },
  explanationHi: { 
    type: String, 
    default: '' 
  },
  testId: { 
    type: String 
  },
  testTitle: { 
    type: String 
  },
  examName: { 
    type: String 
  }
}, { timestamps: true });

bookmarkSchema.index({ userId: 1, questionId: 1 }, { unique: true });

export const Bookmark = mongoose.model('Bookmark', bookmarkSchema);
export default Bookmark;
