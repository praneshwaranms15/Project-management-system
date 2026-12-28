import { useEffect, useState, useRef } from 'react';
import {
  Box, Card, List, ListItemButton, ListItemAvatar, Avatar, ListItemText,
  TextField, Button, Typography, Divider,
} from '@mui/material';
import { useSelector } from 'react-redux';
import dayjs from 'dayjs';
import { extraService, employeeService } from '../../services';
import PageHeader from '../../components/common/PageHeader';

const Chat = () => {
  const { user } = useSelector((s) => s.auth);
  const [chats, setChats] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [message, setMessage] = useState('');
  const bottomRef = useRef(null);

  const loadChats = async () => {
    const { data } = await extraService.getChats();
    setChats(data.data);
  };

  useEffect(() => {
    loadChats();
    if (user?.role === 'admin') {
      employeeService.getAll({ limit: 100 }).then((r) => setEmployees(r.data.data));
    } else {
      // Employees can chat with anyone - load all for simplicity via rankings or a public list
      employeeService.getRankings().then((r) => setEmployees(r.data.data));
    }
  }, [user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeChat?.messages]);

  const openChat = async (participantId) => {
    const { data } = await extraService.getOrCreateChat(participantId);
    setActiveChat(data.data);
  };

  const send = async () => {
    if (!message.trim() || !activeChat) return;
    await extraService.sendMessage(activeChat._id, message);
    setMessage('');
    const { data } = await extraService.getOrCreateChat(
      activeChat.participants.find((p) => p._id !== user._id)?._id
    );
    setActiveChat(data.data);
    loadChats();
  };

  const otherParticipant = (chat) =>
    chat.participants?.find((p) => p._id !== user._id);

  return (
    <Box>
      <PageHeader title="Internal Chat" breadcrumbs={[{ label: 'Chat' }]} />
      <Card sx={{ display: 'flex', height: '70vh' }}>
        <Box sx={{ width: 280, borderRight: 1, borderColor: 'divider', overflow: 'auto' }}>
          <Typography variant="subtitle2" px={2} py={1.5} fontWeight={700}>Conversations</Typography>
          <Divider />
          <List dense>
            {chats.map((c) => {
              const other = otherParticipant(c);
              return (
                <ListItemButton key={c._id} selected={activeChat?._id === c._id} onClick={() => setActiveChat(c)}>
                  <ListItemAvatar>
                    <Avatar>{other?.name?.[0]}</Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={other?.name}
                    secondary={c.messages?.[c.messages.length - 1]?.content?.substring(0, 30)}
                  />
                </ListItemButton>
              );
            })}
          </List>
          <Divider />
          <Typography variant="subtitle2" px={2} py={1} fontWeight={700}>Start New</Typography>
          <List dense>
            {employees.filter((e) => e._id !== user._id).map((e) => (
              <ListItemButton key={e._id} onClick={() => openChat(e._id)}>
                <ListItemAvatar><Avatar sx={{ width: 28, height: 28 }}>{e.name?.[0]}</Avatar></ListItemAvatar>
                <ListItemText primary={e.name} primaryTypographyProps={{ variant: 'body2' }} />
              </ListItemButton>
            ))}
          </List>
        </Box>

        <Box flex={1} display="flex" flexDirection="column">
          {activeChat ? (
            <>
              <Box px={2} py={1.5} borderBottom={1} borderColor="divider">
                <Typography fontWeight={600}>{otherParticipant(activeChat)?.name}</Typography>
              </Box>
              <Box flex={1} overflow="auto" p={2}>
                {activeChat.messages?.map((m, i) => {
                  const isMine = m.sender === user._id || m.sender?._id === user._id;
                  return (
                    <Box key={i} display="flex" justifyContent={isMine ? 'flex-end' : 'flex-start'} mb={1}>
                      <Box
                        sx={{
                          bgcolor: isMine ? 'primary.main' : 'action.hover',
                          color: isMine ? '#fff' : 'text.primary',
                          px: 2, py: 1, borderRadius: 2, maxWidth: '70%',
                        }}
                      >
                        <Typography variant="body2">{m.content}</Typography>
                        <Typography variant="caption" sx={{ opacity: 0.7 }}>
                          {dayjs(m.createdAt).format('h:mm A')}
                        </Typography>
                      </Box>
                    </Box>
                  );
                })}
                <div ref={bottomRef} />
              </Box>
              <Box display="flex" gap={1} p={2} borderTop={1} borderColor="divider">
                <TextField fullWidth size="small" placeholder="Type a message..."
                  value={message} onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && send()} />
                <Button variant="contained" onClick={send}>Send</Button>
              </Box>
            </>
          ) : (
            <Box flex={1} display="flex" alignItems="center" justifyContent="center">
              <Typography color="text.secondary">Select a conversation</Typography>
            </Box>
          )}
        </Box>
      </Card>
    </Box>
  );
};

export default Chat;
