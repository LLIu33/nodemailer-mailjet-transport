'use strict';

// Regression tests for #19 ("sendMail promise not resolving").
// The Mailjet HTTP client is stubbed, so no real API call is needed.
// send()/sendBatch() must work both with a callback (nodemailer style)
// and as a promise (await transport.send(...)), resolving with the
// info object instead of throwing "callback is not a function".

const chai = require('chai');
chai.use(require('chai-as-promised'));
const expect = chai.expect;
const mailjetTransport = require('../');

const BODY = { Messages: [{ To: [{ Email: 'jane@example.org', MessageID: 1, MessageUUID: 'uuid' }] }] };

function stubClient(transport, impl) {
  transport.client = {
    post: () => ({
      request: impl || (async () => ({ body: BODY }))
    })
  };
}

function makeTransport() {
  const transport = mailjetTransport({ auth: { apiKey: 'key', apiSecret: 'secret' }, SandboxMode: true });
  stubClient(transport);
  return transport;
}

const MAIL = { data: { from: 'noreply@example.org', to: 'jane@example.org', subject: 'Hi', text: 'Hello' } };

describe('send / sendBatch promise contract (#19)', () => {
  it('send without callback resolves with the info object', async () => {
    const transport = makeTransport();
    const info = await transport.send(MAIL);
    expect(info).to.eql({ envelope: BODY });
  });

  it('send with callback calls back once and the returned promise resolves with the info', async () => {
    const transport = makeTransport();
    let calls = 0;
    const info = await transport.send(MAIL, (err, result) => {
      calls++;
      expect(err).to.equal(null);
      expect(result).to.eql({ envelope: BODY });
    });
    expect(calls).to.equal(1);
    expect(info).to.eql({ envelope: BODY });
  });

  it('send without callback rejects with the API error, not a TypeError', async () => {
    const transport = makeTransport();
    stubClient(transport, async () => { throw new Error('API boom'); });
    await expect(transport.send(MAIL)).to.be.rejectedWith('API boom');
  });

  it('sendBatch without callback resolves with the info object', async () => {
    const transport = makeTransport();
    const info = await transport.sendBatch([MAIL]);
    expect(info).to.eql({ envelope: BODY });
  });

  it('sendBatch with callback calls back once and the returned promise resolves with the info', async () => {
    const transport = makeTransport();
    let calls = 0;
    const info = await transport.sendBatch([MAIL], (err, result) => {
      calls++;
      expect(err).to.equal(null);
      expect(result).to.eql({ envelope: BODY });
    });
    expect(calls).to.equal(1);
    expect(info).to.eql({ envelope: BODY });
  });
});
