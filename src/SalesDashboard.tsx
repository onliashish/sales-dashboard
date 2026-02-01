import React, { useState, useMemo } from 'react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import Papa from 'papaparse';

const SalesDashboard = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedRegion, setSelectedRegion] = useState('All');
  const [selectedProduct, setSelectedProduct] = useState('All');
  const [selectedYear, setSelectedYear] = useState('All');
  const [selectedMonth, setSelectedMonth] = useState('All');
  const [selectedChannel, setSelectedChannel] = useState('All');
  const [uploadError, setUploadError] = useState(null);

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setLoading(true);
    setUploadError(null);

    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const text = e.target.result;
        const parsed = Papa.parse(text.trim(), {
          header: true,
          dynamicTyping: true,
          skipEmptyLines: true,
          transformHeader: (header) => header.trim()
        });

        if (parsed.errors.length > 0) {
          console.warn('Parse warnings:', parsed.errors);
        }

        if (parsed.data.length === 0) {
          setUploadError('No data found in CSV file');
          setLoading(false);
          return;
        }

        console.log('Loaded data:', parsed.data.length, 'rows');
        console.log('Sample row:', parsed.data[0]);
        setData(parsed.data);
        setLoading(false);
      } catch (err) {
        console.error('Error parsing CSV:', err);
        setUploadError('Error parsing CSV file: ' + err.message);
        setLoading(false);
      }
    };

    reader.onerror = () => {
      setUploadError('Error reading file');
      setLoading(false);
    };

    reader.readAsText(file);
  };

  React.useEffect(() => {
    // Try to load from chat if available (won't work in published artifact)
    const loadData = async () => {
      try {
        const fileContent = await window.fs.readFile('dummysales12.csv', { encoding: 'utf8' });
        const parsed = Papa.parse(fileContent.trim(), {
          header: true,
          dynamicTyping: true,
          skipEmptyLines: true,
          transformHeader: (header) => header.trim()
        });
        
        console.log('Loaded data from chat:', parsed.data.length, 'rows');
        setData(parsed.data);
      } catch (err) {
        console.log('No file in chat environment, waiting for upload');
      }
    };
    loadData();
  }, []);

  const filteredData = useMemo(() => {
    return data.filter(row => {
      if (selectedRegion !== 'All' && row.region !== selectedRegion) return false;
      if (selectedProduct !== 'All' && row.product !== selectedProduct) return false;
      if (selectedYear !== 'All' && row.order_date && !row.order_date.startsWith(selectedYear)) return false;
      if (selectedMonth !== 'All' && row.month !== selectedMonth) return false;
      if (selectedChannel !== 'All' && row.channel !== selectedChannel) return false;
      return true;
    });
  }, [data, selectedRegion, selectedProduct, selectedYear, selectedMonth, selectedChannel]);

  const metrics = useMemo(() => {
    const totalRevenue = filteredData.reduce((sum, row) => sum + (row.revenue || 0), 0);
    const totalUnits = filteredData.reduce((sum, row) => sum + (row.units || 0), 0);
    const totalOrders = filteredData.length;
    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
    const refundedOrders = filteredData.filter(row => row.refunded === 'Yes').length;
    const refundRate = totalOrders > 0 ? (refundedOrders / totalOrders) * 100 : 0;
    const avgDiscount = filteredData.length > 0 
      ? filteredData.reduce((sum, row) => sum + (row.discount || 0), 0) / filteredData.length 
      : 0;

    return { totalRevenue, totalUnits, totalOrders, avgOrderValue, refundRate, avgDiscount };
  }, [filteredData]);

  const monthlyTrend = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const grouped = {};
    
    filteredData.forEach(row => {
      const monthName = row.month;
      if (monthName) {
        if (!grouped[monthName]) {
          grouped[monthName] = { month: monthName, revenue: 0, orders: 0 };
        }
        grouped[monthName].revenue += row.revenue || 0;
        grouped[monthName].orders += 1;
      }
    });

    const result = months.map(m => grouped[m] || { month: m, revenue: 0, orders: 0 });
    return result;
  }, [filteredData]);

  const productRevenue = useMemo(() => {
    const grouped = {};
    filteredData.forEach(row => {
      if (!grouped[row.product]) {
        grouped[row.product] = { product: row.product, revenue: 0, units: 0 };
      }
      grouped[row.product].revenue += row.revenue || 0;
      grouped[row.product].units += row.units || 0;
    });
    return Object.values(grouped).sort((a, b) => b.revenue - a.revenue);
  }, [filteredData]);

  const channelDistribution = useMemo(() => {
    const grouped = {};
    filteredData.forEach(row => {
      if (!grouped[row.channel]) {
        grouped[row.channel] = { channel: row.channel, revenue: 0, orders: 0 };
      }
      grouped[row.channel].revenue += row.revenue || 0;
      grouped[row.channel].orders += 1;
    });
    return Object.values(grouped).sort((a, b) => b.revenue - a.revenue);
  }, [filteredData]);

  const regionPerformance = useMemo(() => {
    const grouped = {};
    filteredData.forEach(row => {
      if (!grouped[row.region]) {
        grouped[row.region] = { region: row.region, revenue: 0 };
      }
      grouped[row.region].revenue += row.revenue || 0;
    });
    return Object.values(grouped).sort((a, b) => b.revenue - a.revenue);
  }, [filteredData]);

  const uniqueValues = useMemo(() => {
    if (data.length === 0) return { regions: [], products: [], years: [], months: [], channels: [] };
    
    const years = [...new Set(data.map(r => r.order_date?.substring(0, 4)).filter(Boolean))].sort();
    
    return {
      regions: [...new Set(data.map(r => r.region).filter(Boolean))].sort(),
      products: [...new Set(data.map(r => r.product).filter(Boolean))].sort(),
      years: years,
      months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      channels: [...new Set(data.map(r => r.channel).filter(Boolean))].sort()
    };
  }, [data]);

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316'];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-500 mx-auto mb-4"></div>
          <div className="text-xl text-gray-600">Loading data...</div>
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="max-w-2xl bg-white rounded-lg shadow-lg p-8">
          <div className="text-center mb-6">
            <div className="text-6xl mb-4">📊</div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Upload Your Sales Data</h2>
            <p className="text-gray-600 mb-6">Get started by uploading your CSV file</p>
          </div>
          
          {uploadError && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-4">
              <p className="text-red-800 font-semibold">Error: {uploadError}</p>
            </div>
          )}

          <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-500 transition-colors">
            <input
              type="file"
              accept=".csv"
              onChange={handleFileUpload}
              className="hidden"
              id="csv-upload"
            />
            <label
              htmlFor="csv-upload"
              className="cursor-pointer"
            >
              <div className="mb-4">
                <svg className="mx-auto h-16 w-16 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </div>
              <p className="text-lg font-semibold text-gray-700 mb-2">Click to upload CSV file</p>
              <p className="text-sm text-gray-500">or drag and drop</p>
              <div className="mt-4">
                <span className="inline-block bg-blue-500 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-600 transition-colors">
                  Choose File
                </span>
              </div>
            </label>
          </div>

          <div className="mt-6 bg-blue-50 border-l-4 border-blue-500 p-4">
            <h3 className="font-semibold text-blue-900 mb-2">📋 Expected CSV Format:</h3>
            <div className="text-sm text-blue-800 space-y-1">
              <p>Your CSV should include these columns:</p>
              <code className="block bg-white p-2 rounded mt-2 text-xs">
                order_id, order_date, month, region, product, channel, source, customer_type, units, unit_price, discount, refunded, revenue
              </code>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Sales Performance Dashboard</h1>
              <p className="text-gray-600">Comprehensive analysis of {data.length.toLocaleString()} sales transactions</p>
            </div>
            <div>
              <input
                type="file"
                accept=".csv"
                onChange={handleFileUpload}
                className="hidden"
                id="csv-reload"
              />
              <label
                htmlFor="csv-reload"
                className="inline-flex items-center px-4 py-2 bg-blue-500 text-white rounded-lg font-semibold hover:bg-blue-600 transition-colors cursor-pointer"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
                Upload New File
              </label>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Filters</h2>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Region</label>
              <select 
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="All">All Regions</option>
                {uniqueValues.regions.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Product</label>
              <select 
                value={selectedProduct}
                onChange={(e) => setSelectedProduct(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="All">All Products</option>
                {uniqueValues.products.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Year</label>
              <select 
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="All">All Years</option>
                {uniqueValues.years.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Month</label>
              <select 
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="All">All Months</option>
                {uniqueValues.months.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Channel</label>
              <select 
                value={selectedChannel}
                onChange={(e) => setSelectedChannel(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="All">All Channels</option>
                {uniqueValues.channels.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform">
            <div className="text-sm font-medium opacity-90 mb-1">Total Revenue</div>
            <div className="text-3xl font-bold">${metrics.totalRevenue.toLocaleString(undefined, {maximumFractionDigits: 0})}</div>
            <div className="text-xs opacity-80 mt-2">{metrics.totalOrders.toLocaleString()} orders</div>
          </div>
          <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform">
            <div className="text-sm font-medium opacity-90 mb-1">Units Sold</div>
            <div className="text-3xl font-bold">{metrics.totalUnits.toLocaleString()}</div>
            <div className="text-xs opacity-80 mt-2">Across all products</div>
          </div>
          <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform">
            <div className="text-sm font-medium opacity-90 mb-1">Avg Order Value</div>
            <div className="text-3xl font-bold">${metrics.avgOrderValue.toLocaleString(undefined, {maximumFractionDigits: 0})}</div>
            <div className="text-xs opacity-80 mt-2">Per transaction</div>
          </div>
          <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform">
            <div className="text-sm font-medium opacity-90 mb-1">Refund Rate</div>
            <div className="text-3xl font-bold">{metrics.refundRate.toFixed(1)}%</div>
            <div className="text-xs opacity-80 mt-2">Avg discount: {metrics.avgDiscount.toFixed(1)}%</div>
          </div>
        </div>

        {/* Charts Row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Monthly Trend */}
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg shadow-md p-6 border border-blue-100">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Monthly Revenue Trend</h2>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={monthlyTrend}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.1}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" />
                <XAxis 
                  dataKey="month" 
                  stroke="#475569" 
                  style={{ fontSize: '13px', fontWeight: 600 }}
                  label={{ value: 'Month', position: 'insideBottom', offset: -5, style: { fill: '#1F2937', fontWeight: 700, fontSize: 14 } }}
                />
                <YAxis 
                  stroke="#475569" 
                  style={{ fontSize: '13px', fontWeight: 600 }}
                  label={{ value: 'Revenue ($)', angle: -90, position: 'insideLeft', style: { fill: '#1F2937', fontWeight: 700, fontSize: 14 } }}
                  tickFormatter={(value) => `$${(value/1000).toFixed(0)}k`}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#FFF', border: '2px solid #3B82F6', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}
                  formatter={(value, name) => {
                    if (name === 'revenue') return [`$${value.toLocaleString()}`, 'Revenue'];
                    return [value, name];
                  }}
                  labelStyle={{ fontWeight: 600, color: '#1F2937' }}
                />
                <Legend 
                  wrapperStyle={{ paddingTop: '10px' }}
                  formatter={(value) => value === 'revenue' ? 'Revenue' : value}
                />
                <Line 
                  type="monotone" 
                  dataKey="revenue" 
                  stroke="#3B82F6" 
                  strokeWidth={3}
                  fill="url(#colorRevenue)"
                  dot={{ fill: '#3B82F6', strokeWidth: 2, r: 5 }}
                  activeDot={{ r: 7, fill: '#1D4ED8' }}
                  name="Revenue"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Product Revenue */}
          <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg shadow-md p-6 border border-green-100">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Revenue by Product</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={productRevenue}>
                <defs>
                  <linearGradient id="colorProduct" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.9}/>
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.6}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" />
                <XAxis 
                  dataKey="product" 
                  stroke="#475569" 
                  style={{ fontSize: '13px', fontWeight: 600 }}
                  label={{ value: 'Product', position: 'insideBottom', offset: -5, style: { fill: '#1F2937', fontWeight: 700, fontSize: 14 } }}
                />
                <YAxis 
                  stroke="#475569" 
                  style={{ fontSize: '13px', fontWeight: 600 }}
                  label={{ value: 'Revenue ($)', angle: -90, position: 'insideLeft', style: { fill: '#1F2937', fontWeight: 700, fontSize: 14 } }}
                  tickFormatter={(value) => `$${(value/1000).toFixed(0)}k`}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#FFF', border: '2px solid #10B981', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}
                  formatter={(value, name) => {
                    if (name === 'revenue') return [`$${value.toLocaleString()}`, 'Revenue'];
                    if (name === 'units') return [value.toLocaleString(), 'Units Sold'];
                    return [value, name];
                  }}
                  labelStyle={{ fontWeight: 600, color: '#1F2937' }}
                />
                <Legend 
                  wrapperStyle={{ paddingTop: '10px' }}
                  formatter={(value) => value === 'revenue' ? 'Revenue' : 'Units Sold'}
                />
                <Bar dataKey="revenue" fill="url(#colorProduct)" radius={[8, 8, 0, 0]} name="Revenue" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Charts Row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Channel Distribution */}
          <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg shadow-md p-6 border border-purple-100">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Revenue by Channel</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={channelDistribution}
                  dataKey="revenue"
                  nameKey="channel"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label={(entry) => {
                    const percent = ((entry.revenue / metrics.totalRevenue) * 100).toFixed(1);
                    return `${entry.channel}: ${percent}%`;
                  }}
                  labelLine={{ stroke: '#6B7280', strokeWidth: 1 }}
                >
                  {channelDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="#FFF" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#FFF', border: '2px solid #8B5CF6', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}
                  formatter={(value, name) => {
                    if (name === 'revenue') return [`$${value.toLocaleString()}`, 'Revenue'];
                    if (name === 'orders') return [value.toLocaleString(), 'Orders'];
                    return [value, name];
                  }}
                />
                <Legend 
                  wrapperStyle={{ paddingTop: '10px' }}
                  formatter={(value) => value}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Region Performance */}
          <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-lg shadow-md p-6 border border-amber-100">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Revenue by Region</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={regionPerformance} layout="vertical">
                <defs>
                  <linearGradient id="colorRegion" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.9}/>
                    <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.6}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" />
                <XAxis 
                  type="number" 
                  stroke="#475569" 
                  style={{ fontSize: '13px', fontWeight: 600 }}
                  label={{ value: 'Revenue ($)', position: 'insideBottom', offset: -5, style: { fill: '#1F2937', fontWeight: 700, fontSize: 14 } }}
                  tickFormatter={(value) => `$${(value/1000).toFixed(0)}k`}
                />
                <YAxis 
                  dataKey="region" 
                  type="category" 
                  stroke="#475569" 
                  width={100} 
                  style={{ fontSize: '13px', fontWeight: 600 }}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#FFF', border: '2px solid #F59E0B', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}
                  formatter={(value, name) => {
                    if (name === 'revenue') return [`$${value.toLocaleString()}`, 'Revenue'];
                    return [value, name];
                  }}
                  labelStyle={{ fontWeight: 600, color: '#1F2937' }}
                />
                <Legend 
                  wrapperStyle={{ paddingTop: '10px' }}
                  formatter={(value) => value === 'revenue' ? 'Revenue' : value}
                />
                <Bar dataKey="revenue" fill="url(#colorRegion)" radius={[0, 8, 8, 0]} name="Revenue" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Key Insights */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Key Insights</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-white rounded-lg p-4 border-l-4 border-blue-500">
              <div className="font-semibold text-blue-900 mb-2">Top Performing Product</div>
              <div className="text-sm text-gray-700">
                {productRevenue[0]?.product || 'N/A'} leads with ${productRevenue[0]?.revenue.toLocaleString(undefined, {maximumFractionDigits: 0}) || 0} in revenue, 
                representing {productRevenue[0] ? ((productRevenue[0].revenue / metrics.totalRevenue) * 100).toFixed(1) : 0}% of total sales.
              </div>
            </div>

            <div className="bg-white rounded-lg p-4 border-l-4 border-green-500">
              <div className="font-semibold text-green-900 mb-2">Channel Efficiency</div>
              <div className="text-sm text-gray-700">
                {channelDistribution[0]?.channel || 'N/A'} is the dominant channel with ${channelDistribution[0]?.revenue.toLocaleString(undefined, {maximumFractionDigits: 0}) || 0} in revenue 
                across {channelDistribution[0]?.orders || 0} orders.
              </div>
            </div>

            <div className="bg-white rounded-lg p-4 border-l-4 border-yellow-500">
              <div className="font-semibold text-yellow-900 mb-2">Regional Leader</div>
              <div className="text-sm text-gray-700">
                {regionPerformance[0]?.region || 'N/A'} region dominates with ${regionPerformance[0]?.revenue.toLocaleString(undefined, {maximumFractionDigits: 0}) || 0}, 
                suggesting strong market presence in this territory.
              </div>
            </div>

            <div className="bg-white rounded-lg p-4 border-l-4 border-red-500">
              <div className="font-semibold text-red-900 mb-2">Refund Analysis</div>
              <div className="text-sm text-gray-700">
                Current refund rate of {metrics.refundRate.toFixed(1)}% 
                {metrics.refundRate > 5 ? ' suggests attention needed on quality or customer satisfaction' : ' is within acceptable range, indicating good product-market fit'}.
              </div>
            </div>

            <div className="bg-white rounded-lg p-4 border-l-4 border-purple-500">
              <div className="font-semibold text-purple-900 mb-2">Discount Strategy</div>
              <div className="text-sm text-gray-700">
                Average discount of {metrics.avgDiscount.toFixed(1)}% 
                {metrics.avgDiscount > 15 ? ' is relatively high - consider testing lower discounts to improve margins' : ' maintains healthy profit margins while driving sales'}.
              </div>
            </div>

            <div className="bg-white rounded-lg p-4 border-l-4 border-indigo-500">
              <div className="font-semibold text-indigo-900 mb-2">Volume Metrics</div>
              <div className="text-sm text-gray-700">
                With {metrics.totalUnits.toLocaleString()} units sold across {metrics.totalOrders} orders, 
                the average order contains {(metrics.totalUnits / metrics.totalOrders).toFixed(1)} units per transaction.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SalesDashboard;