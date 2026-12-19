// Fetches all user applications across pages and downloads them as a CSV file.

import api from '../api/axios.js';

const EXPORT_PAGE_SIZE = 100;

const CSV_COLUMNS = [
  { header: 'Company', getValue: (app) => app.company },
  { header: 'Role', getValue: (app) => app.role },
  { header: 'Status', getValue: (app) => app.status },
  { header: 'Location', getValue: (app) => app.location },
  { header: 'Salary', getValue: (app) => app.salary },
  { header: 'Applied Date', getValue: (app) => formatCsvDate(app.appliedDate) },
  { header: 'Follow-Up Date', getValue: (app) => formatCsvDate(app.followUpDate) },
  { header: 'Job Link', getValue: (app) => app.jobLink },
  { header: 'Notes', getValue: (app) => app.notes },
];

// Converts an ISO date value to YYYY-MM-DD so spreadsheet apps display dates cleanly.
function formatCsvDate(dateValue) {
  if (!dateValue) {
    return '';
  }

  return String(dateValue).slice(0, 10);
}

// Formats today's local date as YYYY-MM-DD for the downloaded CSV filename.
function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Escapes commas, quotes, and newlines per RFC 4180 so values never break CSV columns or rows.
function escapeCsvValue(value) {
  if (value === null || value === undefined) {
    return '';
  }

  const text = String(value);

  // If the value contains a comma, quote, or line break, wrap it in quotes and double inner quotes.
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

// Fetches every page of the signed-in user's applications using limit=100 until all pages are retrieved.
async function fetchAllApplications() {
  const allApplications = [];
  let currentPage = 1;
  let totalPages = 1;

  while (currentPage <= totalPages) {
    const response = await api.get('/applications', {
      params: {
        page: currentPage,
        limit: EXPORT_PAGE_SIZE,
        sort: 'newest',
      },
    });

    const batch = response.data.data || [];
    allApplications.push(...batch);
    totalPages = response.data.totalPages || 1;

    if (batch.length === 0) {
      break;
    }

    currentPage += 1;
  }

  return allApplications;
}

// Converts an array of application records into a CSV string with a header row.
function buildCsvContent(applications) {
  const headerRow = CSV_COLUMNS.map((column) => escapeCsvValue(column.header)).join(',');
  const dataRows = applications.map((application) =>
    CSV_COLUMNS.map((column) => escapeCsvValue(column.getValue(application))).join(',')
  );

  return [headerRow, ...dataRows].join('\r\n');
}

// Triggers a browser file download for the given CSV string and filename.
function triggerCsvDownload(csvContent, filename) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Exports all user applications to a dated CSV file and returns the number of exported records.
async function exportApplicationsToCsv() {
  const applications = await fetchAllApplications();

  if (applications.length === 0) {
    return 0;
  }

  const csvContent = buildCsvContent(applications);
  const filename = `hiretrail-applications-${getTodayDateString()}.csv`;
  triggerCsvDownload(csvContent, filename);

  return applications.length;
}

export default exportApplicationsToCsv;
