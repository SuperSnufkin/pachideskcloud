import express from 'express'; import { ExpressPeerServer } from 'peer';
const a = express(), s = a.listen(9100); a.use('/p', ExpressPeerServer(s, {}));
