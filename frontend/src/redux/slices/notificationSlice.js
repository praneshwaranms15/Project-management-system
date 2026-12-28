import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { notificationService } from '../../services';

export const fetchNotifications = createAsyncThunk('notifications/fetch', async () => {
  const { data } = await notificationService.getAll({ limit: 20 });
  return { notifications: data.data, unreadCount: data.unreadCount };
});

const notificationSlice = createSlice({
  name: 'notifications',
  initialState: {
    items: [],
    unreadCount: 0,
  },
  reducers: {
    addNotification: (state, action) => {
      state.items.unshift(action.payload);
      state.unreadCount += 1;
    },
    setUnreadCount: (state, action) => {
      state.unreadCount = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchNotifications.fulfilled, (state, action) => {
      state.items = action.payload.notifications;
      state.unreadCount = action.payload.unreadCount;
    });
  },
});

export const { addNotification, setUnreadCount } = notificationSlice.actions;
export default notificationSlice.reducer;
