const mongoose = require('mongoose');

const memorySchema = new mongoose.Schema({
    title: { type: String, required: true },
    date: { type: String, required: true },
    location: { type: String, default: 'Our Special Place' },
    imageUrl: { type: String, required: true },
    caption: { type: String, default: '' },
    uploadedBy: { type: String, enum: ['zaw', 'rayy'], required: true },
    isFavorite: { type: Boolean, default: false },
    isTimeCapsule: { type: Boolean, default: false },
    unlockDate: { type: String, default: '' },
    notes: [{
        sender: String,
        text: String,
        createdAt: { type: Date, default: Date.now }
    }]
}, { timestamps: true });

module.exports = mongoose.model('Memory', memorySchema);