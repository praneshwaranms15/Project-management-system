import { useEffect, useState } from 'react';
import {
  Box, Card, CardContent, Typography, IconButton, Chip, Paper,
} from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import dayjs from 'dayjs';
import { calendarService } from '../../services';
import PageHeader from '../../components/common/PageHeader';

const Calendar = () => {
  const [current, setCurrent] = useState(dayjs());
  const [events, setEvents] = useState([]);

  useEffect(() => {
    calendarService
      .getEvents({ month: current.month() + 1, year: current.year() })
      .then((r) => setEvents(r.data.data));
  }, [current]);

  const startOfMonth = current.startOf('month');
  const daysInMonth = current.daysInMonth();
  const startDay = startOfMonth.day();

  const days = [];
  for (let i = 0; i < startDay; i++) days.push(null);
  for (let d = 1; d <= daysInMonth; d++) days.push(d);

  const getEventsForDay = (day) => {
    if (!day) return [];
    const date = current.date(day);
    return events.filter((e) => {
      const start = dayjs(e.start);
      const end = dayjs(e.end);
      return (date.isAfter(start.subtract(1, 'day')) && date.isBefore(end.add(1, 'day')));
    });
  };

  return (
    <Box>
      <PageHeader title="Calendar" breadcrumbs={[{ label: 'Calendar' }]} />

      <Card>
        <CardContent>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
            <IconButton onClick={() => setCurrent(current.subtract(1, 'month'))}>
              <ChevronLeftIcon />
            </IconButton>
            <Typography variant="h6">{current.format('MMMM YYYY')}</Typography>
            <IconButton onClick={() => setCurrent(current.add(1, 'month'))}>
              <ChevronRightIcon />
            </IconButton>
          </Box>

          <Box display="flex" gap={1} mb={2} flexWrap="wrap">
            {[
              { label: 'Leave', color: '#ff9800' },
              { label: 'Deadline', color: '#f44336' },
              { label: 'Holiday', color: '#4caf50' },
              { label: 'Birthday', color: '#e91e63' },
              { label: 'Meeting', color: '#2196f3' },
            ].map((l) => (
              <Chip key={l.label} label={l.label} size="small"
                sx={{ bgcolor: l.color, color: '#fff' }} />
            ))}
          </Box>

          <Box
            display="grid"
            gridTemplateColumns="repeat(7, 1fr)"
            gap={0.5}
          >
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <Typography key={d} align="center" fontWeight={700} variant="body2" py={1}>{d}</Typography>
            ))}
            {days.map((day, i) => {
              const dayEvents = getEventsForDay(day);
              const isToday = day && current.date(day).isSame(dayjs(), 'day');
              return (
                <Paper
                  key={i}
                  variant="outlined"
                  sx={{
                    minHeight: 90, p: 0.5,
                    bgcolor: isToday ? 'primary.main' : 'background.paper',
                    color: isToday ? '#fff' : 'inherit',
                    opacity: day ? 1 : 0.3,
                  }}
                >
                  <Typography variant="caption" fontWeight={isToday ? 700 : 400}>
                    {day || ''}
                  </Typography>
                  {dayEvents.slice(0, 2).map((e) => (
                    <Box
                      key={e.id}
                      sx={{
                        bgcolor: e.color, color: '#fff', borderRadius: 0.5,
                        px: 0.5, mb: 0.25, fontSize: 9, overflow: 'hidden',
                        textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                      }}
                    >
                      {e.title}
                    </Box>
                  ))}
                  {dayEvents.length > 2 && (
                    <Typography variant="caption" sx={{ fontSize: 9 }}>
                      +{dayEvents.length - 2} more
                    </Typography>
                  )}
                </Paper>
              );
            })}
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};

export default Calendar;
