cat << 'EOF' > ~/Desktop/rayy-and-me/client/src/App.jsx
import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import axios from 'axios';
import {
  Heart,
  Send,
  Camera,
  Lock,
  Sparkles,
  MapPin,
  Calendar,
  Plus,
  X,
  MessageCircleHeart,
  Trash2,
  Utensils,
  CheckCircle2,
  BellRing,
  FileText,
  ExternalLink
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'https://rayy-and-me-api.onrender.com';
const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'igyaokeb';
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'mon0tgkh';

const socket = io(API_URL);

const MOODS = [
  { emoji: '🥺', label: 'Missing you' },
  { emoji: '🤗', label: 'Need a hug' },
  { emoji: '☁️', label: 'Daydreaming of you' },
  { emoji: '🥰', label: 'So happy' },
  { emoji: '☕', label: 'Study / Work mode' },
  { emoji: '😴', label: 'Sleepyhead' }
];

const MEAL_LIST = [
  { key: 'breakfast', label: 'Breakfast', emoji: '🥐' },
  { key: 'lunch', label: 'Lunch', emoji: '🍱' },
  { key: 'dinner', label: 'Dinner', emoji: '🍜' }
];

export default function App() {
  const [unlocked, setUnlocked] = useState(() => localStorage.getItem('rayy_unlocked') === 'true');
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');

  const [currentUser, setCurrentUser] = useState(() => localStorage.getItem('rayy_role') || 'zaw');
  const [activeTab, setActiveTab] = useState('mood');
  const [statuses, setStatuses] = useState({ zaw: null, rayy: null });
  const [floatingHearts, setFloatingHearts] = useState([]);
  const [pingToast, setPingToast] = useState('');

  // Mood Form
  const [selectedEmoji, setSelectedEmoji] = useState('🥺');
  const [selectedLabel, setSelectedLabel] = useState('Missing you');
  const [moodNote, setMoodNote] = useState('');

  // Meal Proof Upload
  const mealFileInputRef = useRef(null);
  const [mealProofName, setMealProofName] = useState('');
  const [uploadingMealProof, setUploadingMealProof] = useState(false);

  // Memories
  const [memories, setMemories] = useState([]);
  const [filter, setFilter] = useState('all');
  const [showUpload, setShowUpload] = useState(false);
  const [selectedMemory, setSelectedMemory] = useState(null);
  const [newNote, setNewNote] = useState('');

  // Upload Form (Image or PDF)
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [location, setLocation] = useState('');
  const [caption, setCaption] = useState('');
  const [isCapsule, setIsCapsule] = useState(false);
  const [unlockDate, setUnlockDate] = useState('');
  const [uploading, setUploading] = useState(false);

  const partnerId = currentUser === 'zaw' ? 'rayy' : 'zaw';
  const partnerName = partnerId === 'rayy' ? 'Rayy' : 'Zaw';
  const myName = currentUser === 'zaw' ? 'Zaw' : 'Rayy';

  useEffect(() => {
    if (!unlocked) return;

    axios.get(`${API_URL}/api/status`).then((res) => {
      const map = {};
      res.data.forEach((s) => (map[s.userId] = s));
      setStatuses(map);
    });

    axios.get(`${API_URL}/api/memories`).then((res) => setMemories(res.data));

    socket.on('receive_ping', ({ from, status }) => {
      setStatuses((prev) => ({ ...prev, [from]: status }));
      triggerHearts('💙');
      setPingToast(`💙 ${from === 'rayy' ? 'Rayy' : 'Zaw'} is thinking of you right now!`);
      setTimeout(() => setPingToast(''), 4000);
    });

    socket.on('receive_eat_nudge', ({ from }) => {
      const sender = from === 'rayy' ? 'Rayy' : 'Zaw';
      triggerHearts('🍱');
      setPingToast(`🍱 ${sender} says: Go eat something right now! Don't skip meals 🥺`);
      setTimeout(() => setPingToast(''), 5000);
    });

    socket.on('mood_updated', (updated) => {
      setStatuses((prev) => ({ ...prev, [updated.userId]: updated }));
    });

    socket.on('memory_added', (mem) => {
      setMemories((prev) => [mem, ...prev]);
    });

    socket.on('memory_updated', (updated) => {
      setMemories((prev) => prev.map((m) => (m._id === updated._id ? updated : m)));
      setSelectedMemory((prev) => (prev && prev._id === updated._id ? updated : prev));
    });

    socket.on('memory_deleted', (deletedId) => {
      setMemories((prev) => prev.filter((m) => m._id !== deletedId));
      setSelectedMemory((prev) => (prev && prev._id === deletedId ? null : prev));
    });

    return () => {
      socket.off('receive_ping');
      socket.off('receive_eat_nudge');
      socket.off('mood_updated');
      socket.off('memory_added');
      socket.off('memory_updated');
      socket.off('memory_deleted');
    };
  }, [unlocked]);

  const handleUnlock = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await axios.post(`${API_URL}/api/auth`, { passcode });
      if (res.data.success) {
        localStorage.setItem('rayy_unlocked', 'true');
        setUnlocked(true);
      }
    } catch {
      setAuthError('Secret passcode မှားနေပါတယ် (သို့) Server ခဏနိုးနေပါသည်၊ ထပ်နှိပ်ကြည့်ပါ');
    }
  };

  const switchRole = (role) => {
    setCurrentUser(role);
    localStorage.setItem('rayy_role', role);
  };

  const triggerHearts = (symbol = '💙') => {
    const batch = Array.from({ length: 7 }).map((_, i) => ({
      id: Date.now() + i,
      left: 15 + Math.random() * 70,
      symbol
    }));
    setFloatingHearts((prev) => [...prev, ...batch]);
    setTimeout(() => {
      setFloatingHearts((prev) => prev.filter((h) => !batch.some((b) => b.id === h.id)));
    }, 1900);
  };

  const handleSendPing = () => {
    socket.emit('send_ping', { from: currentUser });
  };

  const handleNudgeToEat = () => {
    socket.emit('nudge_eat', { from: currentUser, to: partnerId });
    setPingToast(`🍱 Sent meal reminder to ${partnerName}!`);
    setTimeout(() => setPingToast(''), 3000);
  };

  const handleToggleMeal = (mealType) => {
    socket.emit('toggle_meal', { userId: currentUser, mealType });
  };

  const handleMealProofFile = async (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;
    setUploadingMealProof(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('upload_preset', UPLOAD_PRESET);

      const cloudRes = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
        method: 'POST',
        body: formData
      });
      const cloudData = await cloudRes.json();

      if (!cloudRes.ok || !cloudData.secure_url) {
        throw new Error(cloudData.error?.message || 'Cloudinary upload failed');
      }

      socket.emit('upload_meal_proof', {
        userId: currentUser,
        imageUrl: cloudData.secure_url,
        mealName: mealProofName.trim() || 'Yummy meal 😋'
      });

      setPingToast(`📸 Meal proof sent to ${partnerName}!`);
      setTimeout(() => setPingToast(''), 3000);
      setMealProofName('');
    } catch (err) {
      alert('Photo upload error: ' + err.message);
    } finally {
      setUploadingMealProof(false);
      e.target.value = '';
    }
  };

  const handleUpdateMood = (e) => {
    e.preventDefault();
    socket.emit('update_mood', {
      userId: currentUser,
      emoji: selectedEmoji,
      label: selectedLabel,
      note: moodNote || selectedLabel
    });
    setMoodNote('');
  };

  const handleUploadMemory = async (e) => {
    e.preventDefault();
    if (!file || !title) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', UPLOAD_PRESET);

      const cloudRes = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`, {
        method: 'POST',
        body: formData
      });
      const cloudData = await cloudRes.json();

      if (!cloudRes.ok || !cloudData.secure_url) {
        throw new Error(cloudData.error?.message || 'Cloudinary upload failed');
      }

      await axios.post(`${API_URL}/api/memories`, {
        title,
        date,
        location,
        caption,
        imageUrl: cloudData.secure_url,
        uploadedBy: currentUser,
        isTimeCapsule: isCapsule,
        unlockDate: isCapsule ? unlockDate : ''
      });

      setShowUpload(false);
      setFile(null);
      setTitle('');
      setLocation('');
      setCaption('');
      setIsCapsule(false);
      setUnlockDate('');
    } catch (err) {
      alert('Upload error: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!newNote.trim() || !selectedMemory) return;
    await axios.post(`${API_URL}/api/memories/${selectedMemory._id}/notes`, {
      sender: myName,
      text: newNote
    });
    setNewNote('');
  };

  const handleDeleteMemory = async (id) => {
    if (!window.confirm('ဒီအမှတ်တရလေးကို တကယ်ဖျက်မှာ သေချာပြီလား?')) return;
    try {
      await axios.delete(`${API_URL}/api/memories/${id}`);
    } catch (err) {
      alert('Delete error: ' + err.message);
    }
  };

  if (!unlocked) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-sky-100 via-blue-100 to-indigo-100 flex items-center justify-center p-4">
        <form
          onSubmit={handleUnlock}
          className="bg-white/70 backdrop-blur-xl border border-white/80 shadow-xl rounded-3xl p-8 w-full max-w-sm text-center"
        >
          <div className="w-16 h-16 bg-sky-500/15 text-sky-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Lock className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-serif font-bold text-slate-800">Zaw & Rayy</h1>
          <p className="text-sm text-slate-500 mt-1 mb-6">Enter our secret passcode to enter</p>
          <input
            type="password"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Secret passcode..."
            className="w-full px-4 py-3 rounded-2xl bg-white/80 border border-sky-200 focus:outline-none focus:ring-2 focus:ring-sky-400 text-center tracking-widest"
          />
          {authError && <p className="text-rose-500 text-xs mt-2">{authError}</p>}
          <button
            type="submit"
            className="w-full mt-4 py-3 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 text-white font-medium shadow-md hover:opacity-95 transition"
          >
            Unlock Our Space 💙
          </button>
        </form>
      </div>
    );
  }

  const partnerStatus = statuses[partnerId];
  const myStatus = statuses[currentUser];

  const filteredMemories = memories.filter((m) => {
    if (filter === 'favorites') return m.isFavorite;
    if (filter === 'capsules') return m.isTimeCapsule;
    return true;
  });

  const isPdfUrl = (url) => url?.toLowerCase().endsWith('.pdf');

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#dff1ff] via-[#eef7ff] to-[#d6ebff] text-slate-800 pb-28 relative overflow-x-hidden">
      {floatingHearts.map((h) => (
        <div
          key={h.id}
          style={{ left: `${h.left}%` }}
          className="fixed bottom-24 text-3xl animate-float pointer-events-none z-50"
        >
          {h.symbol}
        </div>
      ))}

      {pingToast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-white/95 backdrop-blur-md border border-sky-200 text-sky-900 px-5 py-3 rounded-2xl shadow-xl text-xs font-semibold text-center max-w-xs animate-bounce">
          {pingToast}
        </div>
      )}

      <header className="max-w-md mx-auto pt-6 px-5 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-serif font-bold text-slate-800 flex items-center gap-1.5">
            Zaw & Rayy <Sparkles className="w-4 h-4 text-sky-500" />
          </h1>
          <p className="text-xs text-slate-500">Our private sky-blue corner</p>
        </div>

        <div className="bg-white/60 backdrop-blur-md p-1 rounded-full border border-white flex text-xs font-medium shadow-sm">
          <button
            onClick={() => switchRole('zaw')}
            className={`px-3 py-1 rounded-full transition ${
              currentUser === 'zaw' ? 'bg-sky-500 text-white shadow' : 'text-slate-600'
            }`}
          >
            Zaw
          </button>
          <button
            onClick={() => switchRole('rayy')}
            className={`px-3 py-1 rounded-full transition ${
              currentUser === 'rayy' ? 'bg-sky-500 text-white shadow' : 'text-slate-600'
            }`}
          >
            Rayy
          </button>
        </div>
      </header>

      <main className="max-w-md mx-auto px-5 mt-6">
        {activeTab === 'mood' ? (
          <div className="space-y-5">
            <div className="bg-white/65 backdrop-blur-xl border border-white/90 rounded-3xl p-6 shadow-lg relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-sky-600 bg-sky-100/80 px-3 py-1 rounded-full">
                  {partnerName}&apos;s Live Mood
                </span>
                <span className="text-xs text-slate-400">
                  Pings sent: {partnerStatus?.pingCount || 0} 💙
                </span>
              </div>

              <div className="mt-5 flex items-center gap-4">
                <div className="text-5xl bg-sky-50 w-20 h-20 rounded-2xl flex items-center justify-center shadow-inner border border-sky-100">
                  {partnerStatus?.emoji || '☁️'}
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-800">
                    {partnerStatus?.label || 'Thinking of you'}
                  </h2>
                  <p className="text-sm text-slate-600 mt-1 italic">
                    &ldquo;{partnerStatus?.note || '...'}&rdquo;
                  </p>
                </div>
              </div>

              <button
                onClick={handleSendPing}
                className="w-full mt-6 py-3.5 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 text-white font-semibold shadow-md hover:shadow-lg active:scale-95 transition flex items-center justify-center gap-2"
              >
                <Heart className="w-5 h-5 fill-white" />
                Send &ldquo;Thinking of You&rdquo; Ping to {partnerName}
              </button>
              <p className="text-[11px] text-center text-slate-400 mt-2">
                Your total pings today: {myStatus?.pingCount || 0}
              </p>
            </div>

            <div className="bg-white/65 backdrop-blur-xl border border-white/90 rounded-3xl p-5 shadow-md space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                    <Utensils className="w-4 h-4 text-sky-500" /> Did {partnerName} Eat Today?
                  </h3>
                  <button
                    onClick={handleNudgeToEat}
                    className="flex items-center gap-1 text-[11px] font-semibold bg-amber-500 text-white px-3 py-1.5 rounded-full shadow-sm hover:bg-amber-600 active:scale-95 transition"
                  >
                    <BellRing className="w-3.5 h-3.5" /> Nudge to Eat
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {MEAL_LIST.map((m) => {
                    const info = partnerStatus?.meals?.[m.key];
                    return (
                      <div
                        key={m.key}
                        className={`p-2.5 rounded-2xl border text-center ${
                          info?.eaten
                            ? 'bg-emerald-50/90 border-emerald-200 text-emerald-800'
                            : 'bg-white/60 border-slate-100 text-slate-400'
                        }`}
                      >
                        <div className="text-lg">{m.emoji}</div>
                        <div className="text-[11px] font-semibold mt-0.5">{m.label}</div>
                        <div className="text-[10px] mt-0.5">
                          {info?.eaten ? `✅ ${info.time}` : 'Not yet'}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {partnerStatus?.mealProof?.imageUrl && (
                  <div className="mt-3 bg-white/80 p-2.5 rounded-2xl border border-sky-100 flex items-center gap-3">
                    <img
                      src={partnerStatus.mealProof.imageUrl}
                      alt="Meal proof"
                      onClick={() => window.open(partnerStatus.mealProof.imageUrl, '_blank')}
                      className="w-16 h-16 rounded-xl object-cover shadow-sm cursor-pointer"
                    />
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                        {partnerName}&apos;s Meal Proof 📸
                      </span>
                      <p className="text-xs font-semibold text-slate-800 mt-1 truncate">
                        {partnerStatus.mealProof.mealName}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        Sent at {partnerStatus.mealProof.time} (Tap photo to zoom)
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <hr className="border-sky-100" />

              <div>
                <p className="text-xs font-semibold text-slate-600 mb-2">
                  Tap to log {myName}&apos;s meals today:
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {MEAL_LIST.map((m) => {
                    const eaten = myStatus?.meals?.[m.key]?.eaten;
                    return (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => handleToggleMeal(m.key)}
                        className={`py-2 px-2 rounded-2xl border text-xs font-medium flex items-center justify-center gap-1 transition ${
                          eaten
                            ? 'bg-emerald-500 text-white border-emerald-500 shadow-sm'
                            : 'bg-white/80 text-slate-600 border-sky-100 hover:bg-sky-50'
                        }`}
                      >
                        {eaten ? <CheckCircle2 className="w-3.5 h-3.5" /> : <span>{m.emoji}</span>}
                        {m.label}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={mealProofName}
                    onChange={(e) => setMealProofName(e.target.value)}
                    placeholder="What are you eating? (optional)"
                    className="flex-1 px-3 py-2 rounded-xl bg-white/80 border border-sky-200 text-xs focus:outline-none focus:ring-2 focus:ring-sky-400"
                  />
                  <input
                    ref={mealFileInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleMealProofFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingMealProof}
                    onClick={() => mealFileInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-sky-700 transition shrink-0"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    {uploadingMealProof ? 'Sending...' : 'Meal Proof'}
                  </button>
                </div>

                {myStatus?.mealProof?.imageUrl && (
                  <div className="mt-2.5 flex items-center justify-between bg-sky-50/80 px-3 py-2 rounded-xl border border-sky-100">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={myStatus.mealProof.imageUrl}
                        alt="My meal"
                        onClick={() => window.open(myStatus.mealProof.imageUrl, '_blank')}
                        className="w-10 h-10 rounded-lg object-cover cursor-pointer border border-white shadow-sm"
                      />
                      <div>
                        <p className="text-[11px] font-semibold text-sky-900">
                          Sent: {myStatus.mealProof.mealName}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {myStatus.mealProof.time} (Tap photo to zoom)
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-600">Delivered ✓</span>
                  </div>
                )}
              </div>
            </div>

            <form
              onSubmit={handleUpdateMood}
              className="bg-white/60 backdrop-blur-xl border border-white/80 rounded-3xl p-5 shadow-md"
            >
              <h3 className="text-sm font-semibold text-slate-700 mb-3">
                Update {myName}&apos;s Mood
              </h3>
              <div className="grid grid-cols-3 gap-2 mb-3">
                {MOODS.map((m) => (
                  <button
                    type="button"
                    key={m.label}
                    onClick={() => {
                      setSelectedEmoji(m.emoji);
                      setSelectedLabel(m.label);
                    }}
                    className={`p-2.5 rounded-2xl border text-left transition ${
                      selectedLabel === m.label
                        ? 'bg-sky-500 text-white border-sky-500 shadow'
                        : 'bg-white/70 border-sky-100 text-slate-700'
                    }`}
                  >
                    <div className="text-xl">{m.emoji}</div>
                    <div className="text-[11px] font-medium mt-1 truncate">{m.label}</div>
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={moodNote}
                  onChange={(e) => setMoodNote(e.target.value)}
                  placeholder={`Write a sweet note for ${partnerName}...`}
                  className="flex-1 px-4 py-2.5 rounded-2xl bg-white/80 border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-2xl bg-sky-600 text-white hover:bg-sky-700 transition"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex gap-1.5 bg-white/60 p-1 rounded-full border border-white text-xs">
                {['all', 'favorites', 'capsules'].map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`px-3 py-1 rounded-full capitalize ${
                      filter === f ? 'bg-sky-500 text-white' : 'text-slate-600'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>

              <button
                onClick={() => setShowUpload(true)}
                className="flex items-center gap-1 bg-sky-600 text-white text-xs font-medium px-3.5 py-2 rounded-full shadow hover:bg-sky-700"
              >
                <Plus className="w-4 h-4" /> Add Memory
              </button>
            </div>

            {filteredMemories.length === 0 ? (
              <div className="bg-white/60 rounded-3xl p-10 text-center border border-white">
                <Camera className="w-10 h-10 text-sky-400 mx-auto mb-2" />
                <p className="text-sm text-slate-600">
                  No memories here yet. Add a photo or PDF!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3.5">
                {filteredMemories.map((mem) => {
                  const isLocked =
                    mem.isTimeCapsule && mem.unlockDate && new Date(mem.unlockDate) > new Date();
                  return (
                    <div
                      key={mem._id}
                      onClick={() => !isLocked && setSelectedMemory(mem)}
                      className="bg-white p-2.5 pb-3.5 rounded-2xl shadow-md border border-sky-50 cursor-pointer hover:-translate-y-1 transition relative"
                    >
                      <div className="aspect-square rounded-xl overflow-hidden bg-sky-100 relative">
                        {isLocked ? (
                          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-sky-200 to-blue-300 text-sky-900 p-2 text-center">
                            <Lock className="w-6 h-6 mb-1" />
                            <span className="text-[10px] font-bold">Opens {mem.unlockDate}</span>
                          </div>
                        ) : isPdfUrl(mem.imageUrl) ? (
                          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-rose-50 to-sky-100 text-sky-700 p-3 text-center">
                            <FileText className="w-10 h-10 text-rose-500 mb-1.5" />
                            <span className="text-[10px] font-bold uppercase tracking-wider bg-white/80 px-2 py-0.5 rounded-full text-slate-700">
                              PDF Document
                            </span>
                          </div>
                        ) : (
                          <img
                            src={mem.imageUrl}
                            alt={mem.title}
                            className="w-full h-full object-cover"
                          />
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            axios.patch(`${API_URL}/api/memories/${mem._id}/favorite`);
                          }}
                          className="absolute top-2 right-2 bg-white/80 p-1.5 rounded-full shadow"
                        >
                          <Heart
                            className={`w-3.5 h-3.5 ${
                              mem.isFavorite ? 'fill-rose-500 text-rose-500' : 'text-slate-400'
                            }`}
                          />
                        </button>
                      </div>
                      <h4 className="font-serif font-bold text-xs text-slate-800 mt-2 truncate">
                        {mem.title}
                      </h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">{mem.date}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      <nav className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-white/80 backdrop-blur-xl border border-white shadow-xl rounded-full p-1.5 flex gap-2 z-40">
        <button
          onClick={() => setActiveTab('mood')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold transition ${
            activeTab === 'mood' ? 'bg-sky-500 text-white shadow' : 'text-slate-600'
          }`}
        >
          <Heart className="w-4 h-4" /> Mood & Ping
        </button>
        <button
          onClick={() => setActiveTab('memories')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold transition ${
            activeTab === 'memories' ? 'bg-sky-500 text-white shadow' : 'text-slate-600'
          }`}
        >
          <Camera className="w-4 h-4" /> Our Memories
        </button>
      </nav>

      {showUpload && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleUploadMemory}
            className="bg-white rounded-3xl p-6 w-full max-w-sm space-y-3 shadow-2xl"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-serif font-bold text-lg">Save Photo or PDF</h3>
              <button type="button" onClick={() => setShowUpload(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <input
              type="file"
              accept="image/*,application/pdf"
              required
              onChange={(e) => setFile(e.target.files[0])}
              className="text-xs w-full"
            />
            <input
              type="text"
              placeholder="Title (e.g., Love Letter PDF or Coffee Date)"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="px-3 py-2 rounded-xl border text-xs"
              />
              <input
                type="text"
                placeholder="Location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="px-3 py-2 rounded-xl border text-xs"
              />
            </div>
            <textarea
              placeholder="Write the story behind this memory..."
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border text-sm"
              rows="2"
            />
            <label className="flex items-center gap-2 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={isCapsule}
                onChange={(e) => setIsCapsule(e.target.checked)}
              />
              Seal as a Time Capsule 🔒
            </label>
            {isCapsule && (
              <input
                type="date"
                required
                value={unlockDate}
                onChange={(e) => setUnlockDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border text-xs"
              />
            )}
            <button
              disabled={uploading}
              type="submit"
              className="w-full py-3 rounded-2xl bg-sky-600 text-white font-semibold text-sm"
            >
              {uploading ? 'Uploading to Cloud...' : 'Save Memory 💙'}
            </button>
          </form>
        </div>
      )}

      {selectedMemory && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-5 w-full max-w-sm max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-serif font-bold text-lg">{selectedMemory.title}</h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleDeleteMemory(selectedMemory._id)}
                  title="Delete memory"
                  className="p-1.5 rounded-full text-rose-500 hover:bg-rose-50 transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button onClick={() => setSelectedMemory(null)}>
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>
            </div>

            {isPdfUrl(selectedMemory.imageUrl) ? (
              <div className="bg-sky-50 border border-sky-200 rounded-2xl p-5 text-center space-y-3">
                <FileText className="w-12 h-12 text-rose-500 mx-auto" />
                <p className="text-xs text-slate-600 font-medium">This memory is a PDF file</p>
                <a
                  href={selectedMemory.imageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-600 text-white text-xs font-semibold shadow hover:bg-sky-700 transition"
                >
                  Open & Read PDF <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            ) : (
              <img
                src={selectedMemory.imageUrl}
                alt={selectedMemory.title}
                className="w-full rounded-2xl max-h-64 object-cover"
              />
            )}

            <div className="flex items-center gap-3 text-xs text-slate-500 mt-3">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> {selectedMemory.date}
              </span>
              {selectedMemory.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> {selectedMemory.location}
                </span>
              )}
            </div>
            {selectedMemory.caption && (
              <p className="text-sm text-slate-700 mt-2 bg-sky-50/70 p-3 rounded-xl">
                {selectedMemory.caption}
              </p>
            )}

            <div className="mt-4">
              <h4 className="text-xs font-bold text-slate-600 flex items-center gap-1 mb-2">
                <MessageCircleHeart className="w-4 h-4 text-sky-500" /> Love Notes
              </h4>
              <div className="space-y-1.5 max-h-28 overflow-y-auto mb-2">
                {selectedMemory.notes?.map((n, idx) => (
                  <div key={idx} className="text-xs bg-slate-100 px-3 py-1.5 rounded-xl">
                    <span className="font-bold text-sky-700">{n.sender}: </span>
                    {n.text}
                  </div>
                ))}
              </div>
              <form onSubmit={handleAddNote} className="flex gap-1.5">
                <input
                  type="text"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Leave a sweet note..."
                  className="flex-1 px-3 py-2 rounded-xl border text-xs"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-xl bg-sky-500 text-white text-xs"
                >
                  Send
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

