# Sales Dashboard

An interactive sales analytics dashboard built with React, TypeScript, and Recharts.

## Features

- 📊 **Interactive Charts**: Visualize sales data with dynamic charts including line, bar, and pie charts
- 🔍 **Advanced Filtering**: Filter data by region, product, year, month, and sales channel
- 📈 **Key Metrics**: Track total revenue, units sold, average order value, and refund rates
- 📁 **CSV Upload**: Easy data import via CSV file upload
- 🎨 **Modern UI**: Clean, responsive design with Tailwind CSS
- 💡 **AI-Generated Insights**: Automatic analysis and key insights from your data

## Tech Stack

- **React 18** - Modern UI library
- **TypeScript** - Type-safe development
- **Vite** - Fast build tool and dev server
- **Recharts** - Powerful charting library
- **Tailwind CSS** - Utility-first CSS framework
- **PapaParse** - CSV parsing library

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd sales-dashboard
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser and navigate to `http://localhost:5173`

## Usage

1. **Upload Data**: Click the upload button and select a CSV file with your sales data
2. **Apply Filters**: Use the filter dropdowns to narrow down your data view
3. **Analyze**: Review the key metrics cards and interactive charts
4. **Insights**: Read the AI-generated insights panel for data-driven recommendations

### Expected CSV Format

Your CSV file should include the following columns:
- `order_id` - Unique order identifier
- `order_date` - Date of the order (YYYY-MM-DD format)
- `month` - Month name (Jan, Feb, etc.)
- `region` - Sales region
- `product` - Product name
- `channel` - Sales channel
- `source` - Order source
- `customer_type` - Type of customer
- `units` - Number of units sold
- `unit_price` - Price per unit
- `discount` - Discount percentage
- `refunded` - Whether order was refunded (Yes/No)
- `revenue` - Total revenue for the order

## Build for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

## License

MIT

## Author

Created with ❤️ using Vite + React + TypeScript
