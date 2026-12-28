import { useEffect, useState } from 'react';
import { Box, Avatar } from '@mui/material';
import dayjs from 'dayjs';
import { extraService } from '../../services';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import LoadingScreen from '../../components/common/LoadingScreen';

const ActivityLogs = () => {
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    extraService.getActivityLogs({ page: page + 1, limit: 20 }).then((r) => {
      setLogs(r.data.data);
      setTotal(r.data.pagination?.total || 0);
      setLoading(false);
    });
  }, [page]);

  const columns = [
    {
      id: 'user',
      label: 'User',
      render: (r) => (
        <Box display="flex" alignItems="center" gap={1}>
          <Avatar sx={{ width: 28, height: 28 }}>{r.user?.name?.[0]}</Avatar>
          {r.user?.name || 'System'}
        </Box>
      ),
    },
    { id: 'action', label: 'Action', render: (r) => r.action?.replace(/_/g, ' ') },
    { id: 'description', label: 'Description' },
    { id: 'ipAddress', label: 'IP Address' },
    { id: 'createdAt', label: 'Time', render: (r) => dayjs(r.createdAt).format('MMM D, YYYY h:mm A') },
  ];

  if (loading && !logs.length) return <LoadingScreen />;

  return (
    <Box>
      <PageHeader title="Audit / Activity Logs" breadcrumbs={[{ label: 'Activity Logs' }]} />
      <DataTable
        columns={columns}
        rows={logs}
        page={page}
        rowsPerPage={20}
        total={total}
        onPageChange={setPage}
      />
    </Box>
  );
};

export default ActivityLogs;
