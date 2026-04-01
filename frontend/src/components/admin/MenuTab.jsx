import { useState, useEffect } from 'react';
import api, { getCategories } from '../../services/api';
import toast from 'react-hot-toast';

const MenuTab = ({ menu, onMenuUpdate, onLocalUpdate }) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [categories, setCategories] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    price: '',
    isVeg: true,
    spiceLevel: 'mild',
    description: '',
    aliases: ''
  });

  useEffect(() => {
    getCategories().then(data => setCategories(data.map(c => c.name))).catch(() => {});
  }, []);

  const spiceLevels = ['mild', 'medium', 'hot', 'extra-hot'];

  // Get unique categories from menu and add "All" option
  const allCategories = ['All', ...new Set(menu.map(item => item.category))];

  // Filter menu by selected category and search term
  const filteredMenu = menu.filter(item => {
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
    const matchesSearch = searchTerm === '' || 
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.aliases.some(alias => alias.toLowerCase().includes(searchTerm.toLowerCase())) ||
      item.description.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesCategory && matchesSearch;
  });

  const getSpiceLevelIcon = (level) => {
    switch (level) {
      case 'mild': return '🌶️';
      case 'medium': return '🌶️🌶️';
      case 'hot': return '🌶️🌶️🌶️';
      case 'extra-hot': return '🌶️🌶️🌶️🌶️';
      default: return '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const payload = {
        ...formData,
        price: parseFloat(formData.price),
        aliases: formData.aliases.split(',').map(a => a.trim()).filter(a => a),
        available: true
      };

      if (editingItem) {
        await api.put(`/menu/${editingItem._id}`, payload);
        toast.success('Menu item updated successfully!');
      } else {
        await api.post('/menu', payload);
        toast.success('Menu item added successfully!');
      }

      setShowAddForm(false);
      setEditingItem(null);
      resetForm();
      onMenuUpdate();
    } catch (error) {
      toast.error('Failed to save menu item');
      console.error('Menu save error:', error);
    }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      category: item.category,
      price: item.price,
      isVeg: item.isVeg,
      spiceLevel: item.spiceLevel,
      description: item.description,
      aliases: item.aliases.join(', ')
    });
    setShowModal(true);
  };

  const handleDelete = async (item) => {
    if (window.confirm(`Are you sure you want to delete "${item.name}"?`)) {
      try {
        await api.delete(`/menu/${item._id}`);
        toast.success('Menu item deleted successfully!');
        onMenuUpdate();
      } catch (error) {
        toast.error('Failed to delete menu item');
        console.error('Menu delete error:', error);
      }
    }
  };

  const toggleAvailability = async (item) => {
    // Optimistically flip in local state immediately
    const newAvailable = !item.available;
    onLocalUpdate(item._id, { available: newAvailable });
    try {
      await api.put(`/menu/${item._id}`, { available: newAvailable });
    } catch (error) {
      // Revert on failure
      onLocalUpdate(item._id, { available: item.available });
      toast.error('Failed to update availability');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      category: '',
      price: '',
      isVeg: true,
      spiceLevel: 'mild',
      description: '',
      aliases: ''
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 space-y-4 md:space-y-0">
        <div className="flex items-center space-x-4">
          <h2 className="text-2xl font-semibold text-gray-800">Menu Management</h2>
          
          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
          >
            {allCategories.map(category => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center space-x-4">
          {/* Search Bar */}
          <div className="relative">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search menu items..."
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none w-64"
            />
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>
        
          <button
            onClick={() => {
              setEditingItem(null);
              resetForm();
              setShowModal(true);
            }}
            className="bg-gradient-to-r from-orange-500 to-amber-400 text-white font-semibold text-sm px-4 py-2 rounded-xl hover:from-orange-600 hover:to-amber-500 transition-all shadow"
          >
            + Add New Item
          </button>
        </div>
      </div>

      {/* Menu Items Grid */}
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-gray-600">
          Showing {filteredMenu.length} of {menu.length} items
          {selectedCategory !== 'All' && ` in "${selectedCategory}"`}
          {searchTerm && ` matching "${searchTerm}"`}
        </p>
        <div className="flex gap-2 text-xs font-semibold">
          <span className="flex items-center gap-1 bg-green-100 text-green-700 px-2.5 py-1 rounded-full">
            ✅ {menu.filter(i => i.available).length} Available
          </span>
          <span className="flex items-center gap-1 bg-red-100 text-red-600 px-2.5 py-1 rounded-full">
            🚫 {menu.filter(i => !i.available).length} Unavailable
          </span>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredMenu.map((item) => (
        <div key={item._id} className={`border-2 rounded-xl p-4 bg-white shadow-sm hover:shadow-md transition-all ${item.available ? 'border-gray-200 hover:border-orange-300' : 'border-red-200 bg-red-50'}`}>
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${item.isVeg ? 'bg-green-600' : 'bg-red-600'}`}></div>
                <span className="text-sm">{getSpiceLevelIcon(item.spiceLevel)}</span>
                {!item.available && (
                  <span className="text-xs font-bold text-red-500 bg-red-100 px-2 py-0.5 rounded-full">Unavailable</span>
                )}
              </div>
              <div className="flex space-x-1">
                <button
                  onClick={() => toggleAvailability(item)}
                  title={item.available ? 'Mark unavailable' : 'Mark available'}
                  className={`text-xs font-semibold px-2.5 py-1 rounded-lg border transition-colors ${
                    item.available
                      ? 'bg-green-100 text-green-700 border-green-200 hover:bg-red-100 hover:text-red-600 hover:border-red-200'
                      : 'bg-red-100 text-red-600 border-red-200 hover:bg-green-100 hover:text-green-700 hover:border-green-200'
                  }`}
                >
                  {item.available ? '✅ On' : '🚫 Off'}
                </button>
                <button
                  onClick={() => handleEdit(item)}
                  className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                  title="Edit"
                >
                  ✏️
                </button>
                <button
                  onClick={() => handleDelete(item)}
                  className="p-1 text-red-600 hover:bg-red-50 rounded"
                  title="Delete"
                >
                  🗑️
                </button>
              </div>
            </div>



            <h3 className="font-semibold text-gray-800 mb-1">{item.name}</h3>
            <p className="text-sm text-gray-600 mb-2">{item.category}</p>
            <p className="text-xs text-gray-500 mb-2 line-clamp-2">{item.description}</p>
            <p className="text-lg font-bold text-orange-600">₹{item.price}</p>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {filteredMenu.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500">
            {selectedCategory === 'All' 
              ? 'No menu items found. Add your first item to get started.' 
              : `No items found in "${selectedCategory}" category.`}
          </p>
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-800">
                  {editingItem ? 'Edit Menu Item' : 'Add New Menu Item'}
                </h3>
                <button
                  onClick={() => {
                    setShowModal(false);
                    setEditingItem(null);
                    resetForm();
                  }}
                  className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
                >
                  ×
                </button>
              </div>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Name</label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({...formData, category: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                      required
                    >
                      <option value="">Select category</option>
                      {categories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Price (₹)</label>
                    <input
                      type="number"
                      value={formData.price}
                      onChange={(e) => setFormData({...formData, price: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Spice Level</label>
                    <select
                      value={formData.spiceLevel}
                      onChange={(e) => setFormData({...formData, spiceLevel: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                    >
                      {spiceLevels.map(level => (
                        <option key={level} value={level}>{getSpiceLevelIcon(level)} {level}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center space-x-4">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={formData.isVeg}
                        onChange={(e) => setFormData({...formData, isVeg: e.target.checked})}
                        className="mr-2"
                      />
                      <span className="text-sm font-medium text-gray-700">Vegetarian</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                    rows={2}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Voice Aliases (comma-separated)</label>
                  <input
                    type="text"
                    value={formData.aliases}
                    onChange={(e) => setFormData({...formData, aliases: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                    placeholder="e.g., butter chicken, murgh makhani, makhani"
                  />
                </div>

                <div className="flex justify-end space-x-3 pt-4 border-t">
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      setEditingItem(null);
                      resetForm();
                    }}
                    className="text-sm font-semibold px-4 py-2 rounded-xl border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 transition-all"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="bg-gradient-to-r from-orange-500 to-amber-400 text-white font-semibold text-sm px-5 py-2 rounded-xl hover:from-orange-600 hover:to-amber-500 transition-all shadow">
                    {editingItem ? 'Update Item' : 'Add Item'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MenuTab;
