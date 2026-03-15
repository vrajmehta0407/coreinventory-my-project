import { create } from 'zustand';
import ai from '../api/ai';

export const useAIStore = create((set, get) => ({
  // State
  reorderSuggestions: [],
  lowStock: [],
  deadStock: [],
  anomalies: [],
  insights: null,
  optimize: [],
  forecastData: null,
  serviceOnline: null,

  // Loading
  loading: { reorder: false, lowStock: false, deadStock: false, anomalies: false, insights: false, optimize: false, forecast: false },

  // Error
  errors: {},

  setLoading: (key, val) => set(s => ({ loading: { ...s.loading, [key]: val } })),
  setError:   (key, val) => set(s => ({ errors:  { ...s.errors,  [key]: val  } })),

  checkHealth: async () => {
    try {
      await ai.health();
      set({ serviceOnline: true });
    } catch {
      set({ serviceOnline: false });
    }
  },

  fetchReorder: async () => {
    get().setLoading('reorder', true);
    try {
      const res = await ai.reorderSuggestions();
      set({ reorderSuggestions: res.data || [] });
      get().setError('reorder', null);
    } catch (e) {
      get().setError('reorder', e.response?.data?.error || e.message);
    } finally {
      get().setLoading('reorder', false);
    }
  },

  fetchLowStock: async (days = 7) => {
    get().setLoading('lowStock', true);
    try {
      const res = await ai.lowStock(days);
      set({ lowStock: res.data || [] });
      get().setError('lowStock', null);
    } catch (e) {
      get().setError('lowStock', e.response?.data?.error || e.message);
    } finally {
      get().setLoading('lowStock', false);
    }
  },

  fetchDeadStock: async (days = 90) => {
    get().setLoading('deadStock', true);
    try {
      const res = await ai.deadStock(days);
      set({ deadStock: res.data || [] });
      get().setError('deadStock', null);
    } catch (e) {
      get().setError('deadStock', e.response?.data?.error || e.message);
    } finally {
      get().setLoading('deadStock', false);
    }
  },

  fetchAnomalies: async (daysBack = 30) => {
    get().setLoading('anomalies', true);
    try {
      const res = await ai.anomalyDetection(daysBack);
      set({ anomalies: res.data || [] });
      get().setError('anomalies', null);
    } catch (e) {
      get().setError('anomalies', e.response?.data?.error || e.message);
    } finally {
      get().setLoading('anomalies', false);
    }
  },

  fetchInsights: async () => {
    get().setLoading('insights', true);
    try {
      const res = await ai.insights();
      set({ insights: res.data || null });
      get().setError('insights', null);
    } catch (e) {
      get().setError('insights', e.response?.data?.error || e.message);
    } finally {
      get().setLoading('insights', false);
    }
  },

  fetchOptimize: async () => {
    get().setLoading('optimize', true);
    try {
      const res = await ai.optimize();
      set({ optimize: res.data || [] });
      get().setError('optimize', null);
    } catch (e) {
      get().setError('optimize', e.response?.data?.error || e.message);
    } finally {
      get().setLoading('optimize', false);
    }
  },

  fetchForecast: async (productId, days) => {
    get().setLoading('forecast', true);
    try {
      const res = await ai.forecast(productId, days);
      set({ forecastData: res });
      get().setError('forecast', null);
    } catch (e) {
      get().setError('forecast', e.response?.data?.error || e.message);
    } finally {
      get().setLoading('forecast', false);
    }
  },

  fetchAll: async () => {
    const s = get();
    await s.checkHealth();
    await Promise.allSettled([
      s.fetchReorder(),
      s.fetchLowStock(),
      s.fetchDeadStock(),
      s.fetchAnomalies(),
      s.fetchInsights(),
      s.fetchOptimize(),
    ]);
  },
}));
