import React, { useState, useRef } from 'react';
import { Book, Play, Image as ImageIcon, Sparkles, StopCircle, RefreshCw, Volume2 } from 'lucide-react';
import { generateStory, generateIllustration, generateSpeech, checkAndSelectApiKey } from '../services/gemini';
import { ImageSize } from '../types';

const StoryTeller: React.FC = () => {
  const [topic, setTopic] = useState('');
  const [story, setStory] = useState<string | null>(null);
  const [illustration, setIllustration] = useState<string | null>(null);
  const [loadingStory, setLoadingStory] = useState(false);
  const [loadingImage, setLoadingImage] = useState(false);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [imageSize, setImageSize] = useState<ImageSize>(ImageSize.Resolution_1K);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const handleCreateStory = async () => {
    if (!topic.trim()) return;
    setLoadingStory(true);
    setStory(null);
    setIllustration(null);
    stopAudio();
    
    try {
      const text = await generateStory(topic);
      setStory(text);
    } catch (error) {
      console.error(error);
      alert("故事生成失败，AI可能在打盹！");
    } finally {
      setLoadingStory(false);
    }
  };

  const handleGenerateImage = async () => {
    if (!story) return;
    
    // Explicit check for API key before starting loading state
    try {
        const hasKey = await checkAndSelectApiKey();
        if(!hasKey) return;
    } catch(e) {
        // User might have cancelled or error
        return;
    }

    setLoadingImage(true);
    try {
      // Create a prompt based on the story topic or first sentence
      const prompt = `Illustration for a kids story about ${topic}. ${story.substring(0, 100)}...`;
      const img = await generateIllustration(prompt, imageSize);
      setIllustration(img);
    } catch (error) {
      console.error(error);
      alert("插画绘制失败，请重试！");
    } finally {
      setLoadingImage(false);
    }
  };

  const handleReadAloud = async () => {
    if (!story) return;
    if (isPlaying) {
      stopAudio();
      return;
    }

    setLoadingAudio(true);
    try {
      const buffer = await generateSpeech(story);
      playAudio(buffer);
    } catch (error) {
      console.error(error);
      alert("语音生成失败。");
    } finally {
      setLoadingAudio(false);
    }
  };

  const playAudio = (buffer: AudioBuffer) => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    
    const source = audioContextRef.current.createBufferSource();
    source.buffer = buffer;
    source.connect(audioContextRef.current.destination);
    source.onended = () => setIsPlaying(false);
    source.start();
    
    audioSourceRef.current = source;
    setIsPlaying(true);
  };

  const stopAudio = () => {
    if (audioSourceRef.current) {
      audioSourceRef.current.stop();
      audioSourceRef.current = null;
    }
    setIsPlaying(false);
  };

  return (
    <div className="bg-white rounded-3xl shadow-xl border border-orange-100 overflow-hidden min-h-[600px] flex flex-col">
      {/* Top Controls */}
      <div className="bg-orange-50 p-6 border-b border-orange-100">
        <h2 className="text-2xl font-extrabold text-orange-800 mb-4 flex items-center gap-2">
          <Book className="text-orange-500" /> 
          趣味故事生成
        </h2>
        <div className="flex gap-2">
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="想听什么故事？（例如：快乐的油甘果）"
            className="flex-1 px-4 py-3 rounded-xl border border-orange-200 focus:ring-2 focus:ring-orange-400 focus:outline-none text-slate-700 bg-white"
            onKeyDown={(e) => e.key === 'Enter' && handleCreateStory()}
          />
          <button
            onClick={handleCreateStory}
            disabled={loadingStory || !topic.trim()}
            className="bg-orange-500 hover:bg-orange-600 text-white font-bold px-6 py-3 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {loadingStory ? <RefreshCw className="animate-spin" /> : <Sparkles />}
            生成故事
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-6 md:p-8 flex flex-col items-center">
        {!story ? (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 mt-10">
            <Book size={64} className="mb-4 opacity-20" />
            <p>在上方输入主题，开始魔法故事之旅！</p>
          </div>
        ) : (
          <div className="w-full max-w-3xl space-y-8 animate-in fade-in duration-700">
            
            {/* Story Text */}
            <div className="prose prose-lg prose-orange max-w-none text-slate-700 leading-relaxed bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
              {story}
            </div>

            {/* Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200">
              
              {/* TTS Controls */}
              <button
                onClick={handleReadAloud}
                disabled={loadingAudio}
                className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all shadow-sm ${
                  isPlaying 
                    ? 'bg-red-100 text-red-600 hover:bg-red-200' 
                    : 'bg-indigo-600 text-white hover:bg-indigo-700'
                }`}
              >
                {loadingAudio ? (
                   <RefreshCw className="animate-spin" size={20} />
                ) : isPlaying ? (
                   <><StopCircle size={20} /> 停止朗读</>
                ) : (
                   <><Volume2 size={20} /> 朗读故事</>
                )}
              </button>

              {/* Image Controls */}
              <div className="flex items-center gap-2 bg-white p-1 rounded-xl border border-slate-200">
                <select 
                   value={imageSize}
                   onChange={(e) => setImageSize(e.target.value as ImageSize)}
                   className="px-3 py-2 text-sm font-semibold text-slate-600 bg-transparent border-r border-slate-200 focus:outline-none"
                >
                  <option value={ImageSize.Resolution_1K}>1K 分辨率</option>
                  <option value={ImageSize.Resolution_2K}>2K 分辨率</option>
                  <option value={ImageSize.Resolution_4K}>4K 分辨率</option>
                </select>
                <button
                  onClick={handleGenerateImage}
                  disabled={loadingImage}
                  className="px-4 py-2 bg-pink-500 hover:bg-pink-600 text-white rounded-lg font-bold text-sm transition-all flex items-center gap-2"
                >
                  {loadingImage ? <RefreshCw className="animate-spin" size={16} /> : <ImageIcon size={16} />}
                  生成插画
                </button>
              </div>
            </div>

            {/* Illustration Display */}
            {illustration && (
              <div className="mt-6 rounded-3xl overflow-hidden shadow-2xl border-4 border-white animate-in zoom-in duration-500">
                <img src={illustration} alt="Story illustration" className="w-full h-auto object-cover" />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default StoryTeller;