const mongoose = require('mongoose');

const statusSchema = new mongoose.Schema({
    userId: { type: String, enum: ['zaw', 'rayy'], required: true, unique: true },
    emoji: { type: String, default: '🥺' },
    label: { type: String, default: 'Missing you' },
    note: { type: String, default: 'Thinking of you...' },
    pingCount: { type: Number, default: 0 },
    lastPingAt: { type: Date },
    // နေ့စဉ် အစားအသောက် မှတ်တမ်း
    mealsDate: { type: String, default: '' },
    meals: {
        breakfast: { eaten: { type: Boolean, default: false }, time: { type: String, default: '' } },
        lunch: { eaten: { type: Boolean, default: false }, time: { type: String, default: '' } },
        dinner: { eaten: { type: Boolean, default: false }, time: { type: String, default: '' } }
    },
    // စားနေတဲ့ ဓာတ်ပုံ Proof
    mealProof: {
        imageUrl: { type: String, default: '' },
        mealName: { type: String, default: '' },
        time: { type: String, default: '' },
        date: { type: String, default: '' }
    }
}, { timestamps: true });

module.exports = mongoose.model('Status', statusSchema);