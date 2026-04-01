import { useState, useEffect } from 'react';
import { getCategories, addCategory, deleteCategory } from '../../services/api';
import toast from 'react-hot-toast';

const CategoriesTab = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newCategory, setNewCategory] = useState('');
  const [adding, setAdding] = useState(false);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => { loadCategories(); }, []);

  const loadCategories = async () => {
    try {
      const data = await getCategories();
      setCategories(data);
    } catch {
      toast.error('Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    if (!newCategory.trim()) return toast.error('Category name is required');
    setAdding(true);
    try {
      const created = await addCategory(newCategory.trim());
      setCategories(prev => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      setNewCategory('');
      setShowForm(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add category');
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (category) => {
    if (!window.confirm(`Delete "${category.name}"?`)) return;
    try {
      await deleteCategory(category._id);
      setCategories(prev => prev.filter(c => c._id !== category._id));
    } catch {
      toast.error('Failed to delete category');
    }
  };

  if (loading) return (
    <div className="text-center py-12">
      <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
      <p className="mt-2 text-gray-500 text-sm">Loading categories...</p>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-500 to-amber-400 rounded-2xl p-5 text-white flex justify-between items-center shadow-md">
        <div>
          <h2 className="text-xl font-extrabold">Categories</h2>
          <p className="text-orange-100 text-sm">{categories.length} categories</p>
        </div>
        <button
          onClick={() => setShowForm(v => !v)}
          className="bg-white text-orange-500 font-semibold text-sm px-4 py-2 rounded-xl hover:bg-orange-50 transition-all shadow"
        >
          {showForm ? '✕ Cancel' : '+ Add Category'}
        </button>
      </div>

      {/* Add Form */}
      {showForm && (
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex gap-3">
          <input
            type="text"
            value={newCategory}
            onChange={e => setNewCategory(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAdd()}
            placeholder="Category name e.g. Soups"
            className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none text-sm"
            autoFocus
          />
          <button
            onClick={handleAdd}
            disabled={adding}
            className="bg-gradient-to-r from-orange-500 to-amber-400 text-white font-semibold text-sm px-5 py-2.5 rounded-xl hover:from-orange-600 hover:to-amber-500 transition-all disabled:opacity-50"
          >
            {adding ? 'Adding...' : 'Add'}
          </button>
        </div>
      )}

      {/* Categories Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {categories.map((cat, i) => (
          <div key={cat._id} className="relative overflow-hidden bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:shadow-md hover:-translate-y-0.5 transition-all group">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">Category {i + 1}</p>
                <p className="font-bold text-gray-800 text-sm">{cat.name}</p>
              </div>
              <button
                onClick={() => handleDelete(cat)}
                className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg p-1.5 transition-all text-sm"
                title="Delete"
              >
                🗑️
              </button>
            </div>
            <div className="absolute -bottom-3 -right-3 w-14 h-14 rounded-full bg-orange-50"></div>
          </div>
        ))}
      </div>

      {categories.length === 0 && (
        <div className="text-center py-12 text-gray-400">No categories yet. Add one above.</div>
      )}
    </div>
  );
};

export default CategoriesTab;
