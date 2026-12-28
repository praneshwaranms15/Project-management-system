import { useState } from 'react';
import {
  Box, Button, ButtonGroup, Tabs, Tab,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import { useSnackbar } from 'notistack';
import { reportService } from '../../services';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import dayjs from 'dayjs';

const Reports = () => {
  const [tab, setTab] = useState(0);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const { enqueueSnackbar } = useSnackbar();

  const types = ['attendance', 'performance', 'tasks', 'projects', 'leaves'];
  const type = types[tab];

  const loadReport = async () => {
    setLoading(true);
    try {
      const fn = {
        attendance: reportService.attendance,
        performance: reportService.performance,
        tasks: reportService.tasks,
        projects: reportService.projects,
        leaves: reportService.leaves,
      }[type];
      const res = await fn();
      const d = res.data.data;
      setData(Array.isArray(d) ? d : d.tasks || d.report || []);
    } catch {
      enqueueSnackbar('Failed to load report', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (format) => {
    try {
      const res = await reportService.export(type, format);
      const ext = format === 'excel' ? 'xlsx' : format;
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${type}-report.${ext}`;
      a.click();
      enqueueSnackbar('Export downloaded', { variant: 'success' });
    } catch {
      enqueueSnackbar('Export failed', { variant: 'error' });
    }
  };

  const columnMap = {
    attendance: [
      { id: 'employee', label: 'Employee', render: (r) => r.employee?.name },
      { id: 'date', label: 'Date', render: (r) => dayjs(r.date).format('MMM D, YYYY') },
      { id: 'status', label: 'Status' },
      { id: 'totalWorkingHours', label: 'Hours' },
    ],
    performance: [
      { id: 'name', label: 'Employee', render: (r) => r.employee?.name },
      { id: 'tasksAssigned', label: 'Assigned' },
      { id: 'tasksCompleted', label: 'Completed' },
      { id: 'attendancePercent', label: 'Attendance %' },
      { id: 'lateCount', label: 'Late' },
      { id: 'performanceScore', label: 'Score' },
    ],
    tasks: [
      { id: 'name', label: 'Task' },
      { id: 'assignedTo', label: 'Assignee', render: (r) => r.assignedTo?.name },
      { id: 'status', label: 'Status' },
      { id: 'priority', label: 'Priority' },
      { id: 'progress', label: 'Progress', render: (r) => `${r.progress}%` },
    ],
    projects: [
      { id: 'name', label: 'Project' },
      { id: 'clientName', label: 'Client' },
      { id: 'status', label: 'Status' },
      { id: 'progress', label: 'Progress', render: (r) => `${r.progress}%` },
      { id: 'taskCount', label: 'Tasks' },
    ],
    leaves: [
      { id: 'employee', label: 'Employee', render: (r) => r.employee?.name },
      { id: 'leaveType', label: 'Type' },
      { id: 'days', label: 'Days' },
      { id: 'status', label: 'Status' },
    ],
  };

  return (
    <Box>
      <PageHeader title="Reports" breadcrumbs={[{ label: 'Reports' }]} />

      <Tabs value={tab} onChange={(_, v) => { setTab(v); setData([]); }} sx={{ mb: 2 }}>
        <Tab label="Attendance" />
        <Tab label="Performance" />
        <Tab label="Tasks" />
        <Tab label="Projects" />
        <Tab label="Leaves" />
      </Tabs>

      <Box display="flex" gap={2} mb={3} flexWrap="wrap">
        <Button variant="contained" onClick={loadReport} disabled={loading}>
          {loading ? 'Loading...' : 'Generate Report'}
        </Button>
        <ButtonGroup variant="outlined">
          <Button startIcon={<DownloadIcon />} onClick={() => handleExport('csv')}>CSV</Button>
          <Button startIcon={<DownloadIcon />} onClick={() => handleExport('excel')}>Excel</Button>
          <Button startIcon={<DownloadIcon />} onClick={() => handleExport('pdf')}>PDF</Button>
        </ButtonGroup>
      </Box>

      <DataTable columns={columnMap[type]} rows={data} />
    </Box>
  );
};

export default Reports;
