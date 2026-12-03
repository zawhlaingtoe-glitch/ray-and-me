require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');

const Status = require('./models/Status');
const Memory = require('./models/Memory');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(cors());
app.use(express.json());

const getTodayStr = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD

mongoose.connect(process.env.MONGODB_URI)
    .then(async() => {
        console.log('✅ MongoDB Connected for Zaw & Rayy');
        const users = [
            { userId: 'zaw', emoji: '☁️', label: 'Thinking of Rayy', note: 'Did you eat yet? 💙' },
            { userId: 'rayy', emoji: '✨', label: 'Miss you', note: 'Hope your day is going well!' }
        ];
        for (const u of users) {
            await Status.findOneAndUpdate({ userId: u.userId }, { $setOnInsert: u }, { upsert: true });
        }
    })
    .catch((err) => console.error('❌ MongoDB Error:', err));

app.post('/api/auth', (req, res) => {
    if (req.body.passcode === process.env.APP_PASSCODE) {
        return res.json({ success: true });
    }
    res.status(401).json({ success: false, message: 'Wrong secret code' });
});

app.get('/api/status', async(req, res) => {
    const today = getTodayStr();
    const statuses = await Status.find();
    // နေ့သစ်ကူးသွားပါက Meal check-in များကို အလိုအလျောက် Reset လုပ်ပေးမည်
    for (const s of statuses) {
        if (s.mealsDate !== today) {
            s.mealsDate = today;
            s.meals = {
                breakfast: { eaten: false, time: '' },
                lunch: { eaten: false, time: '' },
                dinner: { eaten: false, time: '' }
            };
            if (s.mealProof ?.date !== today) {
                s.mealProof = { imageUrl: '', mealName: '', time: '', date: today };
            }
            await s.save();
        }
    }
    res.json(statuses);
});

app.get('/api/memories', async(req, res) => {
    const memories = await Memory.find().sort({ createdAt: -1 });
    res.json(memories);
});

app.post('/api/memories', async(req, res) => {
    const memory = await Memory.create(req.body);
    io.emit('memory_added', memory);
    res.json(memory);
});

app.patch('/api/memories/:id/favorite', async(req, res) => {
    const memory = await Memory.findById(req.params.id);
    memory.isFavorite = !memory.isFavorite;
    await memory.save();
    io.emit('memory_updated', memory);
    res.json(memory);
});

app.post('/api/memories/:id/notes', async(req, res) => {
    const memory = await Memory.findById(req.params.id);
    memory.notes.push({ sender: req.body.sender, text: req.body.text });
    await memory.save();
    io.emit('memory_updated', memory);
    res.json(memory);
});

app.delete('/api/memories/:id', async(req, res) => {
    try {
        await Memory.findByIdAndDelete(req.params.id);
        io.emit('memory_deleted', req.params.id);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// Real-time Socket.io Events
io.on('connection', (socket) => {
    socket.on('send_ping', async({ from }) => {
        const updated = await Status.findOneAndUpdate({ userId: from }, { $inc: { pingCount: 1 }, lastPingAt: new Date() }, { returnDocument: 'after' });
        io.emit('receive_ping', { from, status: updated });
    });

    socket.on('update_mood', async({ userId, emoji, label, note }) => {
        const updated = await Status.findOneAndUpdate({ userId }, { emoji, label, note }, { returnDocument: 'after' });
        io.emit('mood_updated', updated);
    });

    // 1. Meal Check-in Toggle
    socket.on('toggle_meal', async({ userId, mealType }) => {
        const today = getTodayStr();
        const doc = await Status.findOne({ userId });
        if (doc.mealsDate !== today) {
            doc.mealsDate = today;
            doc.meals = {
                breakfast: { eaten: false, time: '' },
                lunch: { eaten: false, time: '' },
                dinner: { eaten: false, time: '' }
            };
        }
        const current = doc.meals[mealType] ?.eaten || false;
        const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        doc.meals[mealType] = {
            eaten: !current,
            time: !current ? nowTime : ''
        };
        await doc.save();
        io.emit('mood_updated', doc);
    });

    // 2. Nudge to Eat (ထမင်းစားဖို့ လှမ်းသတိပေးခြင်း)
    socket.on('nudge_eat', ({ from, to }) => {
        io.emit('receive_eat_nudge', { from, to });
    });

    // 3. Proof of Meal Photo
    socket.on('upload_meal_proof', async({ userId, imageUrl, mealName }) => {
        const today = getTodayStr();
        const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const updated = await Status.findOneAndUpdate({ userId }, { mealProof: { imageUrl, mealName, time: nowTime, date: today } }, { returnDocument: 'after' });
        io.emit('mood_updated', updated);
    });
});

const PORT = process.env.PORT || 5001;
server.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));