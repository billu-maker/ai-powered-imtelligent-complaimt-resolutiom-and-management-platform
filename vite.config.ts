import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      proxy: {
        '/api': {
          target: 'http://localhost:5000',
          changeOrigin: true,
          secure: false,
        },
      },
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'index.html'),
          login: path.resolve(__dirname, 'login.html'),
          register: path.resolve(__dirname, 'register.html'),
          complaint: path.resolve(__dirname, 'complaint.html'),
          trackComplaint: path.resolve(__dirname, 'track-complaint.html'),
          complaints: path.resolve(__dirname, 'complaints.html'),
          
          citizenDashboard: path.resolve(__dirname, 'citizen/dashboard.html'),
          citizenComplaints: path.resolve(__dirname, 'citizen/complaints.html'),
          citizenComplaintDetails: path.resolve(__dirname, 'citizen/complaint-details.html'),
          citizenProfile: path.resolve(__dirname, 'citizen/profile.html'),

          officerDashboard: path.resolve(__dirname, 'officer/dashboard.html'),
          officerComplaints: path.resolve(__dirname, 'officer/complaints.html'),
          officerComplaintDetails: path.resolve(__dirname, 'officer/complaint-details.html'),
          officerProfile: path.resolve(__dirname, 'officer/profile.html'),

          adminDashboard: path.resolve(__dirname, 'admin/dashboard.html'),
          adminComplaints: path.resolve(__dirname, 'admin/complaints.html'),
          adminOfficers: path.resolve(__dirname, 'admin/officers.html'),
          adminDepartments: path.resolve(__dirname, 'admin/departments.html'),
          adminSettings: path.resolve(__dirname, 'admin/settings.html'),
        },
      },
    },
  };
});
