import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';
import {
  BarChart3,
  Link as LinkIcon,
  Trash2,
  ExternalLink,
  ArrowUpRight,
  Loader2,
  AlertCircle,
  Plus,
  X
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

interface DashboardStats {
  summary: {
    totalUrls: number;
    totalClicks: number;
  };
  trends: {
    date: string;
    count: number;
  }[];
}

interface Url {
  id: number;
  shortCode: string;
  targetUrl: string;
  userId: number;
  clickCount: number;
  createdAt: string;
}

const StatCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode; trend?: string }> = ({
  title, value, icon, trend
}) => (
  <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between">
    <div>
      <p className="text-sm font-medium text-gray-500 mb-1">{title}</p>
      <h3 className="text-3xl font-bold text-gray-900">{value}</h3>
      {trend && (
        <div className="mt-2 flex items-center gap-1 text-xs font-medium text-green-600">
          <ArrowUpRight className="w-3 h-3" /> {trend}
        </div>
      )}
    </div>
    <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
      {icon}
    </div>
  </div>
);

export const Dashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [urls, setUrls] = useState<Url[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create URL state
  const [isCreating, setIsCreating] = useState(false);
  const [newUrl, setNewUrl] = useState({ url: '', alias: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const fetchData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [statsRes, urlsRes] = await Promise.all([
        api.get('/auth/dashboard'),
        api.get('/urls')
      ]);
      setStats(statsRes.data);
      setUrls(urlsRes.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load dashboard data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setIsSubmitting(true);

    try {
      await api.post('/urls', newUrl);
      setNewUrl({ url: '', alias: '' });
      setIsCreating(false);
      await fetchData(); // Refresh data
    } catch (err: any) {
      setCreateError(err.response?.data?.message || 'Failed to create URL');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this URL?')) return;

    try {
      await api.delete(`/urls/${id}`);
      // Optimistic update: remove from list and decrement total count
      setUrls(prev => prev.filter(url => url.id !== id));
      setStats(prev => prev ? {
        ...prev,
        summary: {
          ...prev.summary,
          totalUrls: prev.summary.totalUrls - 1
        }
      } : null);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to delete URL');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
          <p className="text-gray-500 font-medium">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-md text-center">
          <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Something went wrong</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={fetchData}
            className="px-6 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-500">Welcome back, {user?.name}!</p>
          </div>
          <button
            onClick={logout}
            className="px-4 py-2 bg-white text-gray-700 border border-gray-200 rounded-lg font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-2 shadow-sm"
          >
            Logout
          </button>
        </div>

        {/* Create URL Section */}
        <div className="mb-8">
          {!isCreating ? (
            <button
              onClick={() => setIsCreating(true)}
              className="w-full md:w-auto px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 flex items-center justify-center gap-2"
            >
              <Plus className="w-5 h-5" /> Create New Link
            </button>
          ) : (
            <div className="bg-white p-6 rounded-2xl shadow-md border border-indigo-100 animate-in fade-in slide-in-from-top-4 duration-300">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-bold text-gray-900">Shorten a New URL</h2>
                <button onClick={() => setIsCreating(false)} className="text-gray-400 hover:text-gray-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleCreateUrl} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-gray-500 uppercase mb-1 ml-1">Target URL</label>
                  <input
                    type="url"
                    required
                    placeholder="https://example.com/very-long-page"
                    className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                    value={newUrl.url}
                    onChange={e => setNewUrl({ ...newUrl, url: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase mb-1 ml-1">Custom Alias (Optional)</label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="my-link"
                      className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                      value={newUrl.alias}
                      onChange={e => setNewUrl({ ...newUrl, alias: e.target.value })}
                    />
                  </div>
                </div>
                <div className="md:col-span-3 flex items-center justify-between gap-4 mt-2">
                  {createError && <p className="text-sm text-red-500 font-medium">{createError}</p>}
                  <div className="flex gap-3 ml-auto">
                    <button
                      type="button"
                      onClick={() => setIsCreating(false)}
                      className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-800"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-6 py-2 bg-indigo-600 text-white rounded-lg font-bold hover:bg-indigo-700 transition-colors flex items-center gap-2 disabled:opacity-50"
                    >
                      {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                      Create Link
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <StatCard
            title="Total URLs"
            value={stats?.summary.totalUrls ?? 0}
            icon={<LinkIcon className="w-6 h-6" />}
          />
          <StatCard
            title="Total Clicks"
            value={stats?.summary.totalClicks ?? 0}
            icon={<BarChart3 className="w-6 h-6" />}
          />
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Chart Section */}
          <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-gray-900">Click Trends</h2>
              <span className="text-xs font-medium text-gray-400">Last 30 days</span>
            </div>
            <div className="h-64 w-full">
              {stats?.trends && stats.trends.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats.trends}>
                    <defs>
                      <linearGradient id="colorClicks" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                    <XAxis
                      dataKey="date"
                      axisLine={false}
                      tickLine={false}
                      tick={{fontSize: 12, fill: '#9ca3af'}}
                      dy={10}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{fontSize: 12, fill: '#9ca3af'}}
                    />
                    <Tooltip
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0, 0 / 0.1)' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="count"
                      stroke="#4f46e5"
                      strokeWidth={3}
                      fillOpacity={1}
                      fill="url(#colorClicks)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-gray-400 gap-2">
                  <BarChart3 className="w-10 h-10 opacity-20" />
                  <p>No click data available yet</p>
                </div>
              )}
            </div>
          </div>

          {/* Right Column Placeholder/Info */}
          <div className="bg-indigo-600 p-6 rounded-2xl shadow-lg text-white flex flex-col justify-between">
            <div className="mb-6">
              <h2 className="text-xl font-bold mb-2">Pro Tip 💡</h2>
              <p className="text-indigo-100 text-sm leading-relaxed">
                Use custom aliases to make your links more memorable and trustworthy for your audience.
              </p>
            </div>
            <div className="p-4 bg-indigo-500/30 rounded-xl border border-indigo-400/30">
              <p className="text-xs font-medium text-indigo-100 uppercase mb-2">Quick Guide</p>
              <ul className="text-sm text-indigo-50 space-y-2">
                <li className="flex gap-2">
                  <span className="font-bold">1.</span> Paste your long URL
                </li>
                <li className="flex gap-2">
                  <span className="font-bold">2.</span> Add an optional alias
                </li>
                <li className="flex gap-2">
                  <span className="font-bold">3.</span> Share and track!
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* URLs Table */}
        <div className="mt-8 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900">Your URLs</h2>
            <span className="px-3 py-1 bg-gray-100 text-gray-600 text-xs font-medium rounded-full">
              {urls.length} Total
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase font-semibold">
                <tr>
                  <th className="px-6 py-4">Original URL</th>
                  <th className="px-6 py-4">Short Link</th>
                  <th className="px-6 py-4 text-center">Clicks</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {urls.length > 0 ? (
                  urls.map(url => (
                    <tr key={url.id} className="hover:bg-gray-50 transition-colors group">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-gray-600 truncate max-w-[200px] md:max-w-md" title={url.targetUrl}>
                            {url.targetUrl}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <a
                          href={`http://localhost:3000/s/${url.shortCode}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-medium text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                        >
                          snap.link/{url.shortCode} <ExternalLink className="w-3 h-3" />
                        </a>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className="text-sm font-semibold text-gray-900">
                          {url.clickCount}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => handleDelete(url.id)}
                          className="p-2 text-gray-400 hover:text-red-600 transition-colors opacity-0 group-hover:opacity-100"
                          title="Delete URL"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-gray-500">
                      <div className="flex flex-col items-center gap-2">
                        <LinkIcon className="w-10 h-10 opacity-20" />
                        <p>You haven't created any URLs yet.</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
