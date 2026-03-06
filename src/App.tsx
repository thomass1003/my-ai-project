import React, { useState, useEffect } from 'react';
import { Heart, Calendar, Camera, Plus, CheckCircle2, Circle, Trash2, MapPin, Image as ImageIcon, Film, FolderPlus, Upload, X, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Moment, BucketItem, Anniversary, Album, Media } from './types';

export default function App() {
  const [moments, setMoments] = useState<Moment[]>([]);
  const [bucketList, setBucketList] = useState<BucketItem[]>([]);
  const [anniversaries, setAnniversaries] = useState<Anniversary[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [activeTab, setActiveTab] = useState<'timeline' | 'bucket' | 'anniversary' | 'gallery'>('timeline');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAlbumModal, setShowAlbumModal] = useState(false);
  const [selectedAlbum, setSelectedAlbum] = useState<Album | null>(null);
  const [albumMedia, setAlbumMedia] = useState<Media[]>([]);

  // Form states
  const [newMoment, setNewMoment] = useState({ title: '', content: '', date: new Date().toISOString().split('T')[0], image_url: '' });
  const [newBucketItem, setNewBucketItem] = useState('');
  const [newAnniversary, setNewAnniversary] = useState({ title: '', date: '', reminder_days: 0 });
  const [newAlbum, setNewAlbum] = useState({ name: '', description: '' });
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedAlbum) {
      fetchAlbumMedia(selectedAlbum.id);
    }
  }, [selectedAlbum]);

  const fetchData = async () => {
    const [momentsRes, bucketRes, annivRes, albumsRes] = await Promise.all([
      fetch('/api/moments'),
      fetch('/api/bucket-list'),
      fetch('/api/anniversaries'),
      fetch('/api/albums')
    ]);
    setMoments(await momentsRes.json());
    setBucketList(await bucketRes.json());
    setAnniversaries(await annivRes.json());
    setAlbums(await albumsRes.json());
  };

  const fetchAlbumMedia = async (albumId: number) => {
    const res = await fetch(`/api/albums/${albumId}/media`);
    setAlbumMedia(await res.json());
  };

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      return data.url;
    } finally {
      setUploading(false);
    }
  };

  const handleAddMoment = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/moments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newMoment)
    });
    setNewMoment({ title: '', content: '', date: new Date().toISOString().split('T')[0], image_url: '' });
    setShowAddModal(false);
    fetchData();
  };

  const handleAddAnniversary = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/anniversaries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newAnniversary)
    });
    setNewAnniversary({ title: '', date: '', reminder_days: 0 });
    fetchData();
  };

  const handleAddAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/albums', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newAlbum)
    });
    setNewAlbum({ name: '', description: '' });
    setShowAlbumModal(false);
    fetchData();
  };

  const handleAddMedia = async (albumId: number, file: File) => {
    const url = await handleFileUpload(file);
    const type = file.type.startsWith('video/') ? 'video' : 'image';
    await fetch('/api/media', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ album_id: albumId, type, url, description: '' })
    });
    fetchAlbumMedia(albumId);
  };

  const handleAddBucketItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBucketItem.trim()) return;
    await fetch('/api/bucket-list', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task: newBucketItem })
    });
    setNewBucketItem('');
    fetchData();
  };

  const toggleBucketItem = async (id: number, completed: boolean) => {
    await fetch(`/api/bucket-list/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed: !completed })
    });
    fetchData();
  };

  const deleteBucketItem = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    await fetch(`/api/bucket-list/${id}`, { method: 'DELETE' });
    fetchData();
  };

  const deleteAnniversary = async (id: number) => {
    await fetch(`/api/anniversaries/${id}`, { method: 'DELETE' });
    fetchData();
  };

  const deleteMoment = async (id: number) => {
    if (!confirm('Are you sure you want to delete this memory?')) return;
    await fetch(`/api/moments/${id}`, { method: 'DELETE' });
    fetchData();
  };

  const deleteMedia = async (id: number, albumId: number) => {
    await fetch(`/api/media/${id}`, { method: 'DELETE' });
    fetchAlbumMedia(albumId);
  };

  return (
    <div className="min-h-screen pb-24">
      {/* Header */}
      <header className="pt-12 pb-8 px-6 text-center">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-block"
        >
          <div className="flex items-center justify-center gap-2 mb-2">
            <Heart className="text-romantic-500 fill-romantic-500" size={24} />
            <span className="text-xs uppercase tracking-[0.3em] font-semibold text-stone-400">Our Story</span>
            <Heart className="text-romantic-500 fill-romantic-500" size={24} />
          </div>
          <h1 className="serif text-5xl md:text-6xl font-light text-stone-800 italic">LoveLog</h1>
        </motion.div>
      </header>

      {/* Main Content */}
      <main className="max-w-2xl mx-auto px-6">
        {/* Tabs */}
        <div className="flex justify-center gap-8 mb-12 border-b border-stone-200">
          {[
            { id: 'timeline', label: 'Memories', icon: Camera },
            { id: 'gallery', label: 'Gallery', icon: ImageIcon },
            { id: 'bucket', label: 'Bucket List', icon: Heart },
            { id: 'anniversary', label: 'Dates', icon: Calendar },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`pb-4 text-sm font-medium transition-all relative ${
                activeTab === tab.id ? 'text-romantic-600' : 'text-stone-400 hover:text-stone-600'
              }`}
            >
              <div className="flex items-center gap-2">
                <tab.icon size={16} />
                {tab.label}
              </div>
              {activeTab === tab.id && (
                <motion.div 
                  layoutId="activeTab"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-romantic-500"
                />
              )}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'timeline' && (
            <motion.div
              key="timeline"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-8"
            >
              <button 
                onClick={() => setShowAddModal(true)}
                className="w-full py-4 border-2 border-dashed border-stone-200 rounded-2xl text-stone-400 hover:border-romantic-300 hover:text-romantic-500 transition-all flex items-center justify-center gap-2 group"
              >
                <Plus size={20} className="group-hover:rotate-90 transition-transform" />
                Add a new memory
              </button>

              {moments.map((moment) => (
                <div key={moment.id} className="glass rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                  {moment.image_url && (
                    <img 
                      src={moment.image_url} 
                      alt={moment.title} 
                      className="w-full h-64 object-cover"
                      referrerPolicy="no-referrer"
                    />
                  )}
                  <div className="p-8">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <span className="text-xs font-mono text-romantic-400 uppercase tracking-wider">{moment.date}</span>
                        <h3 className="serif text-2xl font-medium text-stone-800 mt-1">{moment.title}</h3>
                      </div>
                      <button 
                        onClick={() => deleteMoment(moment.id)}
                        className="text-stone-300 hover:text-romantic-400 transition-colors p-2"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                    <p className="text-stone-600 leading-relaxed whitespace-pre-wrap">{moment.content}</p>
                  </div>
                </div>
              ))}
            </motion.div>
          )}

          {activeTab === 'bucket' && (
            <motion.div
              key="bucket"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-6"
            >
              <form onSubmit={handleAddBucketItem} className="flex gap-2">
                <input
                  type="text"
                  value={newBucketItem}
                  onChange={(e) => setNewBucketItem(e.target.value)}
                  placeholder="What should we do next?"
                  className="flex-1 px-6 py-4 rounded-2xl bg-white border border-stone-200 focus:outline-none focus:ring-2 focus:ring-romantic-300 transition-all"
                />
                <button type="submit" className="px-6 py-4 bg-romantic-500 text-white rounded-2xl hover:bg-romantic-600 transition-all">
                  <Plus size={24} />
                </button>
              </form>

              <div className="space-y-3">
                {bucketList.map((item) => (
                  <div 
                    key={item.id}
                    onClick={() => toggleBucketItem(item.id, item.completed)}
                    className={`flex items-center gap-4 p-5 rounded-2xl cursor-pointer transition-all ${
                      item.completed ? 'bg-stone-100 opacity-60' : 'bg-white shadow-sm hover:shadow-md'
                    }`}
                  >
                    {item.completed ? (
                      <CheckCircle2 className="text-romantic-500" />
                    ) : (
                      <Circle className="text-stone-300" />
                    )}
                    <span className={`flex-1 text-lg ${item.completed ? 'line-through text-stone-400' : 'text-stone-700'}`}>
                      {item.task}
                    </span>
                    <button 
                      onClick={(e) => deleteBucketItem(e, item.id)}
                      className="text-stone-300 hover:text-romantic-400 transition-colors p-2"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === 'gallery' && (
            <motion.div
              key="gallery"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-6"
            >
              {!selectedAlbum ? (
                <>
                  <button 
                    onClick={() => setShowAlbumModal(true)}
                    className="w-full py-4 border-2 border-dashed border-stone-200 rounded-2xl text-stone-400 hover:border-romantic-300 hover:text-romantic-500 transition-all flex items-center justify-center gap-2 group"
                  >
                    <FolderPlus size={20} className="group-hover:scale-110 transition-transform" />
                    Create new album
                  </button>

                  <div className="grid grid-cols-2 gap-4">
                    {albums.map((album) => (
                      <div 
                        key={album.id}
                        onClick={() => setSelectedAlbum(album)}
                        className="glass p-6 rounded-3xl cursor-pointer hover:shadow-md transition-all group relative"
                      >
                        <div className="w-12 h-12 bg-romantic-100 rounded-2xl flex items-center justify-center mb-4 group-hover:bg-romantic-200 transition-colors">
                          <ImageIcon className="text-romantic-500" size={24} />
                        </div>
                        <h3 className="serif text-xl font-medium text-stone-800">{album.name}</h3>
                        <p className="text-stone-400 text-sm line-clamp-1">{album.description || 'No description'}</p>
                        <ChevronRight className="absolute right-4 top-1/2 -translate-y-1/2 text-stone-200 group-hover:text-romantic-300 transition-colors" />
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <button 
                      onClick={() => setSelectedAlbum(null)}
                      className="text-stone-400 hover:text-stone-600 flex items-center gap-1 text-sm"
                    >
                      <X size={16} /> Back to albums
                    </button>
                    <h3 className="serif text-2xl italic">{selectedAlbum.name}</h3>
                  </div>

                  <div className="relative">
                    <input
                      type="file"
                      id="media-upload"
                      className="hidden"
                      accept="image/*,video/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleAddMedia(selectedAlbum.id, file);
                      }}
                    />
                    <label 
                      htmlFor="media-upload"
                      className={`w-full py-8 border-2 border-dashed border-stone-200 rounded-3xl flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-romantic-300 hover:bg-romantic-50/30 transition-all ${uploading ? 'opacity-50 pointer-events-none' : ''}`}
                    >
                      <Upload className="text-stone-400" size={32} />
                      <span className="text-stone-500 font-medium">{uploading ? 'Uploading...' : 'Upload Photo or Video'}</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    {albumMedia.map((item) => (
                      <div key={item.id} className="relative group aspect-square rounded-2xl overflow-hidden glass">
                        {item.type === 'image' ? (
                          <img src={item.url} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <video src={item.url} className="w-full h-full object-cover" />
                        )}
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <button 
                            onClick={() => deleteMedia(item.id, selectedAlbum.id)}
                            className="p-3 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/40 transition-colors"
                          >
                            <Trash2 size={20} />
                          </button>
                        </div>
                        {item.type === 'video' && (
                          <div className="absolute top-2 right-2 p-1 bg-black/20 backdrop-blur-md rounded-md">
                            <Film size={12} className="text-white" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'anniversary' && (
            <motion.div
              key="anniversary"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-6"
            >
              <div className="glass p-8 rounded-3xl text-center">
                <div className="w-16 h-16 bg-romantic-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Calendar className="text-romantic-500" size={32} />
                </div>
                <h3 className="serif text-2xl mb-2 italic">Days Together</h3>
                <div className="text-5xl font-light text-romantic-600 mb-4">
                  {Math.floor((new Date().getTime() - new Date('2024-01-01').getTime()) / (1000 * 60 * 60 * 24))}
                </div>
                <p className="text-stone-400 text-sm uppercase tracking-widest">Since January 1st, 2024</p>
              </div>

              <form onSubmit={handleAddAnniversary} className="glass p-6 rounded-3xl space-y-4">
                <h4 className="serif text-xl italic">Add Special Date</h4>
                <div className="grid grid-cols-2 gap-4">
                  <input
                    required
                    type="text"
                    placeholder="Event Name"
                    value={newAnniversary.title}
                    onChange={(e) => setNewAnniversary({ ...newAnniversary, title: e.target.value })}
                    className="px-4 py-3 rounded-xl bg-stone-50 border border-stone-100 focus:outline-none focus:ring-2 focus:ring-romantic-300"
                  />
                  <input
                    required
                    type="date"
                    value={newAnniversary.date}
                    onChange={(e) => setNewAnniversary({ ...newAnniversary, date: e.target.value })}
                    className="px-4 py-3 rounded-xl bg-stone-50 border border-stone-100 focus:outline-none focus:ring-2 focus:ring-romantic-300"
                  />
                </div>
                <div className="flex items-center gap-4">
                  <label className="text-sm text-stone-500">Remind me</label>
                  <select 
                    value={newAnniversary.reminder_days}
                    onChange={(e) => setNewAnniversary({ ...newAnniversary, reminder_days: parseInt(e.target.value) })}
                    className="px-4 py-2 rounded-xl bg-stone-50 border border-stone-100 focus:outline-none focus:ring-2 focus:ring-romantic-300"
                  >
                    <option value={0}>On the day</option>
                    <option value={1}>1 day before</option>
                    <option value={3}>3 days before</option>
                    <option value={7}>1 week before</option>
                  </select>
                  <button type="submit" className="flex-1 py-3 bg-romantic-500 text-white rounded-xl hover:bg-romantic-600 transition-all font-medium">
                    Save Date
                  </button>
                </div>
              </form>

              <div className="space-y-4">
                <h4 className="text-xs uppercase tracking-[0.2em] font-bold text-stone-400 px-2">Our Milestones</h4>
                {anniversaries.map((anniv) => {
                  const daysLeft = Math.ceil((new Date(anniv.date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
                  return (
                    <div key={anniv.id} className="flex items-center justify-between p-6 bg-white rounded-2xl shadow-sm group">
                      <div>
                        <h5 className="font-medium text-stone-800">{anniv.title}</h5>
                        <p className="text-sm text-stone-400">{anniv.date}</p>
                        {anniv.reminder_days > 0 && (
                          <span className="text-[10px] text-romantic-400 uppercase font-bold tracking-tighter">
                            Remind {anniv.reminder_days} days before
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <span className={`${daysLeft < 0 ? 'text-stone-300' : 'text-romantic-500'} font-medium`}>
                            {daysLeft < 0 ? 'Passed' : `${daysLeft} days`}
                          </span>
                        </div>
                        <button 
                          onClick={() => deleteAnniversary(anniv.id)}
                          className="opacity-0 group-hover:opacity-100 text-stone-300 hover:text-romantic-500 transition-all"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Add Memory Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-[2rem] shadow-2xl overflow-hidden"
            >
              <div className="p-8">
                <h2 className="serif text-3xl mb-6 italic">Capture a Moment</h2>
                <form onSubmit={handleAddMoment} className="space-y-4">
                  <div>
                    <label className="block text-xs uppercase tracking-widest font-bold text-stone-400 mb-2">Title</label>
                    <input
                      required
                      type="text"
                      value={newMoment.title}
                      onChange={(e) => setNewMoment({ ...newMoment, title: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl bg-stone-50 border border-stone-100 focus:outline-none focus:ring-2 focus:ring-romantic-300"
                      placeholder="What happened today?"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs uppercase tracking-widest font-bold text-stone-400 mb-2">Date</label>
                      <input
                        required
                        type="date"
                        value={newMoment.date}
                        onChange={(e) => setNewMoment({ ...newMoment, date: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-stone-50 border border-stone-100 focus:outline-none focus:ring-2 focus:ring-romantic-300"
                      />
                    </div>
                    <div>
                      <label className="block text-xs uppercase tracking-widest font-bold text-stone-400 mb-2">Photo URL</label>
                      <input
                        type="text"
                        value={newMoment.image_url}
                        onChange={(e) => setNewMoment({ ...newMoment, image_url: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-stone-50 border border-stone-100 focus:outline-none focus:ring-2 focus:ring-romantic-300"
                        placeholder="https://..."
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-widest font-bold text-stone-400 mb-2">The Story</label>
                    <textarea
                      required
                      rows={4}
                      value={newMoment.content}
                      onChange={(e) => setNewMoment({ ...newMoment, content: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl bg-stone-50 border border-stone-100 focus:outline-none focus:ring-2 focus:ring-romantic-300 resize-none"
                      placeholder="Tell the story..."
                    />
                  </div>
                  <div className="flex gap-3 pt-4">
                    <button 
                      type="button"
                      onClick={() => setShowAddModal(false)}
                      className="flex-1 py-4 rounded-2xl text-stone-500 font-medium hover:bg-stone-50 transition-all"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      className="flex-[2] py-4 rounded-2xl bg-romantic-500 text-white font-medium hover:bg-romantic-600 shadow-lg shadow-romantic-200 transition-all"
                    >
                      Save Memory
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Album Modal */}
      <AnimatePresence>
        {showAlbumModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAlbumModal(false)}
              className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-[2rem] shadow-2xl overflow-hidden"
            >
              <div className="p-8">
                <h2 className="serif text-3xl mb-6 italic">New Album</h2>
                <form onSubmit={handleAddAlbum} className="space-y-4">
                  <div>
                    <label className="block text-xs uppercase tracking-widest font-bold text-stone-400 mb-2">Album Name</label>
                    <input
                      required
                      type="text"
                      value={newAlbum.name}
                      onChange={(e) => setNewAlbum({ ...newAlbum, name: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl bg-stone-50 border border-stone-100 focus:outline-none focus:ring-2 focus:ring-romantic-300"
                      placeholder="e.g., Summer Trip 2024"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-widest font-bold text-stone-400 mb-2">Description</label>
                    <textarea
                      rows={3}
                      value={newAlbum.description}
                      onChange={(e) => setNewAlbum({ ...newAlbum, description: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl bg-stone-50 border border-stone-100 focus:outline-none focus:ring-2 focus:ring-romantic-300 resize-none"
                      placeholder="Tell us about this collection..."
                    />
                  </div>
                  <div className="flex gap-3 pt-4">
                    <button 
                      type="button"
                      onClick={() => setShowAlbumModal(false)}
                      className="flex-1 py-4 rounded-2xl text-stone-500 font-medium hover:bg-stone-50 transition-all"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      className="flex-[2] py-4 rounded-2xl bg-romantic-500 text-white font-medium hover:bg-romantic-600 transition-all shadow-lg shadow-romantic-200"
                    >
                      Create Album
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Floating Action Button for Mobile (Optional) */}
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-4 px-6 py-3 glass rounded-full shadow-lg md:hidden">
        <button onClick={() => setActiveTab('timeline')} className={activeTab === 'timeline' ? 'text-romantic-500' : 'text-stone-400'}><Camera size={24} /></button>
        <button onClick={() => setActiveTab('gallery')} className={activeTab === 'gallery' ? 'text-romantic-500' : 'text-stone-400'}><ImageIcon size={24} /></button>
        <button onClick={() => setActiveTab('bucket')} className={activeTab === 'bucket' ? 'text-romantic-500' : 'text-stone-400'}><Heart size={24} /></button>
        <button onClick={() => setActiveTab('anniversary')} className={activeTab === 'anniversary' ? 'text-romantic-500' : 'text-stone-400'}><Calendar size={24} /></button>
      </div>
    </div>
  );
}
