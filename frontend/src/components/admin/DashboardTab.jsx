import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

const StatCard = ({ title, value, icon, gradient, sub }) => (
  <div className={`relative overflow-hidden rounded-2xl p-5 text-white shadow-md hover:shadow-xl hover:-translate-y-1 transition-all duration-300 ${gradient}`}>
    <div className="flex items-start justify-between">
      <div>
        <p className="text-xs font-medium text-white text-opacity-80 uppercase tracking-wider mb-1">{title}</p>
        <p className="text-3xl font-extrabold">{value}</p>
        {sub && <p className="text-xs mt-1 text-white text-opacity-70">{sub}</p>}
      </div>
      <div className="text-4xl opacity-80">{icon}</div>
    </div>
    {/* decorative circle */}
    <div className="absolute -bottom-4 -right-4 w-24 h-24 rounded-full bg-white opacity-10"></div>
  </div>
);

const DashboardTab = ({ analytics }) => {
  if (!analytics) return <div className="text-center py-8 text-gray-400">No analytics data available</div>;

  const formatCurrency = (value) => `₹${Number(value).toLocaleString()}`;

  return (
    <div className="space-y-6">

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Today's Revenue"
          value={formatCurrency(analytics.todayRevenue)}
          icon="💰"
          gradient="bg-gradient-to-br from-green-400 to-emerald-600"
          sub="Earned today"
        />
        <StatCard
          title="Weekly Revenue"
          value={formatCurrency(analytics.weeklyRevenue)}
          icon="📈"
          gradient="bg-gradient-to-br from-blue-400 to-blue-600"
          sub="Last 7 days"
        />
        <StatCard
          title="Total Revenue"
          value={formatCurrency(analytics.totalRevenue)}
          icon="💎"
          gradient="bg-gradient-to-br from-purple-400 to-purple-700"
          sub="All time"
        />
        <StatCard
          title="Total Bills"
          value={analytics.totalBills}
          icon="🧾"
          gradient="bg-gradient-to-br from-orange-400 to-amber-500"
          sub="Generated"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <h3 className="text-sm font-bold text-gray-700 mb-4 flex items-center gap-2">🏆 Top 10 Ordered Items</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={analytics.topItems}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="_id" angle={-40} textAnchor="end" height={70} tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{ borderRadius: '10px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
                formatter={(v) => [`${v} units`, 'Qty']}
              />
              <Bar dataKey="total" fill="url(#barGrad)" radius={[6, 6, 0, 0]} />
              <defs>
                <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f97316" />
                  <stop offset="100%" stopColor="#fbbf24" />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <h3 className="text-sm font-bold text-gray-700 mb-4 flex items-center gap-2">📅 Revenue Trend (Last 7 Days)</h3>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={analytics.revenue7Days}>
              <defs>
                <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{ borderRadius: '10px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
                formatter={(v) => [formatCurrency(v), 'Revenue']}
              />
              <Area type="monotone" dataKey="revenue" stroke="#f97316" strokeWidth={2.5} fill="url(#areaGrad)" dot={{ r: 4, fill: '#f97316' }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-gradient-to-br from-orange-50 to-amber-50 border border-orange-100 rounded-2xl p-5 hover:shadow-md transition-all">
          <p className="text-xs font-semibold text-orange-400 uppercase tracking-wider mb-1">Avg Bill Value</p>
          <p className="text-4xl font-extrabold text-orange-600">{formatCurrency(analytics.avgBillValue)}</p>
          <p className="text-xs text-gray-400 mt-1">per transaction</p>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Quick Stats</p>
          <div className="space-y-2.5">
            {[
              { label: 'Total Menu Items', value: analytics.menuCount ?? '—', color: 'bg-orange-100 text-orange-600' },
              { label: 'Total Tables',     value: analytics.tableCount ?? '—',  color: 'bg-blue-100 text-blue-600' },
              { label: 'System Status',    value: '🟢 Online', color: 'bg-green-100 text-green-700' },
            ].map(({ label, value, color }) => (
              <div key={label} className="flex justify-between items-center">
                <span className="text-sm text-gray-500">{label}</span>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${color}`}>{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

    </div>
  );
};

export default DashboardTab;
