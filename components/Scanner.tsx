import React, { useState, useRef } from 'react';
import { Camera, Upload, CheckCircle, AlertTriangle, Loader2, XCircle } from 'lucide-react';
import { analyzeFruitQuality } from '../services/gemini';
import { FruitAnalysis } from '../types';

const Scanner: React.FC = () => {
  const [image, setImage] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<FruitAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      setImage(base64);
      setAnalysis(null);
      setError(null);
      performAnalysis(base64.split(',')[1]); // Remove data URL prefix
    };
    reader.readAsDataURL(file);
  };

  const performAnalysis = async (base64Data: string) => {
    setLoading(true);
    try {
      const result = await analyzeFruitQuality(base64Data);
      setAnalysis(result);
    } catch (err: any) {
      console.error(err);
      setError("图片分析失败，请重试。");
    } finally {
      setLoading(false);
    }
  };

  const getScoreLabel = (score: number) => {
    if (score >= 80) return '优秀';
    if (score >= 60) return '良好';
    if (score >= 40) return '一般';
    return '较差';
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl p-8 shadow-xl border border-lime-100">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-extrabold text-lime-900 mb-2">油甘果品质检测仪</h2>
          <p className="text-slate-500">
            基于 Gemini Vision 识别油甘果缺陷并进行智能分级。
          </p>
        </div>

        {/* Upload Area */}
        <div className="flex flex-col items-center justify-center gap-4">
          {!image ? (
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="w-full h-64 border-4 border-dashed border-lime-200 rounded-3xl flex flex-col items-center justify-center bg-lime-50/50 hover:bg-lime-100/50 hover:border-lime-400 transition-all cursor-pointer group"
            >
              <div className="bg-white p-4 rounded-full shadow-sm mb-4 group-hover:scale-110 transition-transform">
                <Upload className="text-lime-600" size={32} />
              </div>
              <p className="text-lime-800 font-semibold">点击上传或拍照</p>
              <p className="text-lime-600 text-sm mt-1">支持 JPG, PNG 格式</p>
            </div>
          ) : (
            <div className="relative w-full rounded-3xl overflow-hidden shadow-lg group">
              <img src={image} alt="Uploaded fruit" className="w-full h-auto max-h-[500px] object-cover" />
              <button 
                onClick={() => { setImage(null); setAnalysis(null); }}
                className="absolute top-4 right-4 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full backdrop-blur-sm transition-all opacity-0 group-hover:opacity-100"
              >
                <XCircle size={24} />
              </button>
            </div>
          )}
          
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept="image/*" 
            className="hidden" 
          />
        </div>

        {/* Loading State */}
        {loading && (
          <div className="mt-8 flex flex-col items-center text-lime-700 animate-pulse">
            <Loader2 className="animate-spin mb-2" size={32} />
            <span className="font-semibold">正在分析油甘果品质...</span>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="mt-6 p-4 bg-red-50 text-red-600 rounded-xl flex items-center gap-3 border border-red-100">
            <AlertTriangle size={20} />
            {error}
          </div>
        )}

        {/* Analysis Results */}
        {analysis && (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Overall Score Card */}
            <div className="col-span-1 md:col-span-2 bg-gradient-to-r from-lime-600 to-green-700 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
               <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-white/20 rounded-full blur-2xl"></div>
               <div className="flex justify-between items-center relative z-10">
                 <div>
                   <p className="text-lime-100 font-medium mb-1">品质评分</p>
                   <div className="text-5xl font-extrabold tracking-tight">{analysis.qualityScore}<span className="text-2xl opacity-70">/100</span></div>
                 </div>
                 <div className={`text-xl font-bold px-4 py-2 rounded-lg backdrop-blur-md bg-white/20 border border-white/30`}>
                    {getScoreLabel(analysis.qualityScore)}
                 </div>
               </div>
               <p className="mt-4 text-lime-50 leading-relaxed border-t border-white/20 pt-4">
                 {analysis.summary}
               </p>
            </div>

            {/* Stats Cards */}
            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5">
              <div className="flex items-center gap-3 mb-4">
                <CheckCircle className="text-green-500" />
                <h3 className="font-bold text-slate-700">优质果</h3>
              </div>
              <div className="text-4xl font-bold text-slate-800">{analysis.goodCount}</div>
              <p className="text-sm text-slate-400 mt-1">检测到的完好果实</p>
            </div>

            <div className="bg-red-50 border border-red-100 rounded-2xl p-5">
              <div className="flex items-center gap-3 mb-4">
                <AlertTriangle className="text-red-500" />
                <h3 className="font-bold text-red-700">瑕疵果</h3>
              </div>
              <div className="text-4xl font-bold text-red-800">{analysis.defectiveCount}</div>
              <p className="text-sm text-red-400 mt-1">检测到的问题果实</p>
            </div>

            {/* Issues List */}
            {analysis.issues.length > 0 && (
              <div className="col-span-1 md:col-span-2 bg-white border border-slate-200 rounded-2xl p-6">
                <h3 className="font-bold text-slate-800 mb-4">识别出的缺陷</h3>
                <div className="flex flex-wrap gap-2">
                  {analysis.issues.map((issue, idx) => (
                    <span key={idx} className="px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-sm font-medium border border-orange-200">
                      {issue}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Scanner;