import { io, Socket } from 'socket.io-client';
import { API_URL } from './util';

export const createSocket = (): Socket =>
    io(API_URL, {
        withCredentials: true,
        autoConnect: false,
        forceNew: true,
    });
