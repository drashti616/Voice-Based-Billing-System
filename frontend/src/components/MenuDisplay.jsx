import { useState } from 'react';

const MenuDisplay = ({ menu, categories, selectedCategory, onSelectCategory }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const getSpiceLevelIcon = (level) => {
    switch (level) {
      case 'mild':       return '🌶️';
      case 'medium':     return '🌶️🌶️';
      case 'hot':        return '🌶️🌶️🌶️';
      case 'extra-hot':  return '🌶️🌶️🌶️🌶️';
      default:           return '';
    }
  };

  const filteredMenu = menu.filter(item => {
    if (!searchTerm) return true;
    const s = searchTerm.toLowerCase();
    return (
      item.name.toLowerCase().includes(s) ||
      item.aliases.some(a => a.toLowerCase().includes(s)) ||
      item.description.toLowerCase().includes(s)
    );
  });

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
      {/* Header */}
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">🍽️ Menu</h2>
        <div className="relative">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search..."
            className="pl-9 pr-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none w-40 bg-gray-50"
          />
          <svg className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2 mb-4">
        {categories.map((category) => (
          <button
            key={category}
            onClick={() => onSelectCategory(category)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              selectedCategory === category
                ? 'bg-gradient-to-r from-orange-400 to-amber-500 text-white shadow-sm shadow-orange-200'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      {/* Menu Items */}
      <div className="space-y-2 max-h-[600px] overflow-y-auto">
        {filteredMenu.map((item, index) => (
          <div
            key={item._id}
            className={`flex items-start justify-between p-3 rounded-xl border transition-all ${
              !item.available
                ? 'bg-gray-100 border-gray-200 opacity-60 cursor-not-allowed'
                : index % 2 === 0
                  ? 'bg-gradient-to-br from-gray-50 to-white border-gray-200 hover:border-orange-300 hover:shadow-md hover:-translate-y-0.5'
                  : 'bg-white border-gray-100 hover:border-orange-200 hover:shadow-md hover:-translate-y-0.5'
            }`}
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <div className={`w-2 h-2 rounded-full flex-shrink-0 ${item.isVeg ? 'bg-green-500' : 'bg-red-500'}`}></div>
                <h3 className={`font-semibold text-sm truncate ${item.available ? 'text-gray-800' : 'text-gray-400 line-through'}`}>{item.name}</h3>
                <span className="text-xs flex-shrink-0">{getSpiceLevelIcon(item.spiceLevel)}</span>
                {!item.available && (
                  <span className="text-xs font-bold text-red-400 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded-full flex-shrink-0">Not Available</span>
                )}
              </div>
              <p className="text-xs text-gray-500 line-clamp-1 ml-4">{item.description}</p>
            </div>
            <span className={`ml-3 font-bold text-sm flex-shrink-0 ${item.available ? 'text-orange-600' : 'text-gray-400'}`}>₹{item.price}</span>
          </div>
        ))}

        {filteredMenu.length === 0 && (
          <div className="text-center py-10">
            <div className="text-3xl mb-2">🔍</div>
            <p className="text-gray-500 text-sm">No items found</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MenuDisplay;
