import * as signalR from '@microsoft/signalr';

let connection: signalR.HubConnection | null = null;

export const startSignalRConnection = (): signalR.HubConnection | null => {
  const token = localStorage.getItem('token');
  if (!token) return null;

  if (connection && connection.state !== signalR.HubConnectionState.Disconnected) {
    return connection;
  }

  connection = new signalR.HubConnectionBuilder()
    .withUrl('/hubs/app', {
      accessTokenFactory: () => token
    })
    .withAutomaticReconnect()
    .build();

  connection.on('ReceiveNotification', (notification) => {
    window.dispatchEvent(new CustomEvent('notification:received', { detail: notification }));
  });

  connection.on('ReceiveCrudUpdate', (event) => {
    window.dispatchEvent(new CustomEvent('crud:update', { detail: event }));
  });

  connection.start()
    .then(() => console.log('[SignalR] Connected successfully'))
    .catch((err) => console.error('[SignalR] Connection failed: ', err));

  return connection;
};

export const stopSignalRConnection = () => {
  if (connection) {
    connection.stop()
      .then(() => {
        connection = null;
        console.log('[SignalR] Disconnected successfully');
      })
      .catch((err) => console.error('[SignalR] Disconnection failed: ', err));
  }
};
