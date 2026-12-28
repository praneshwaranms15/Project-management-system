import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { io } from 'socket.io-client';
import { addNotification } from '../redux/slices/notificationSlice';
import { useSnackbar } from 'notistack';

const useSocket = () => {
  const socketRef = useRef(null);
  const { user, isAuthenticated } = useSelector((s) => s.auth);
  const dispatch = useDispatch();
  const { enqueueSnackbar } = useSnackbar();

  useEffect(() => {
    if (!isAuthenticated || !user?._id) return;

    const socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000', {
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;
    socket.emit('join', user._id);

    socket.on('notification', (notification) => {
      dispatch(addNotification(notification));
      enqueueSnackbar(notification.title, { variant: 'info' });

      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(notification.title, { body: notification.message });
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [isAuthenticated, user?._id, dispatch, enqueueSnackbar]);

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  return socketRef;
};

export default useSocket;
