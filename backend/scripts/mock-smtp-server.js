import net from 'node:net';

const host = process.env.SMTP_HOST || '127.0.0.1';
const port = Number(process.env.SMTP_PORT || 2525);

function handleLine(socket, state, line) {
  state.message += `${line}\n`;

  if (state.inData) {
    if (line === '.') {
      console.log('\n--- received message ---');
      console.log(state.message.trimEnd());
      console.log('--- end message ---\n');
      socket.write('250 queued\r\n');
      state.inData = false;
      state.message = '';
    }
    return;
  }

  if (/^(EHLO|HELO)\b/i.test(line)) socket.write('250 localhost\r\n');
  else if (/^(MAIL FROM|RCPT TO)\b/i.test(line)) socket.write('250 OK\r\n');
  else if (/^DATA\b/i.test(line)) {
    state.inData = true;
    socket.write('354 end with <CR><LF>.<CR><LF>\r\n');
  } else if (/^QUIT\b/i.test(line)) {
    socket.write('221 bye\r\n');
    socket.end();
  } else {
    socket.write('250 OK\r\n');
  }
}

const server = net.createServer((socket) => {
  const state = { buffer: '', inData: false, message: '' };
  socket.write('220 local mock smtp\r\n');
  socket.on('data', (chunk) => {
    state.buffer += chunk;
    for (;;) {
      const index = state.buffer.indexOf('\n');
      if (index < 0) break;
      const line = state.buffer.slice(0, index).replace(/\r$/, '');
      state.buffer = state.buffer.slice(index + 1);
      handleLine(socket, state, line);
    }
  });
});

server.listen(port, host, () => {
  console.log(`mock smtp listening on ${host}:${port}`);
});
