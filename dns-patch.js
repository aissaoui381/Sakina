// Patches dns.lookup to use Google DNS (8.8.8.8) so EAS CLI can reach
// api.expo.dev when the system DNS server can't resolve it.
const dns = require('dns');

const resolver = new dns.Resolver();
resolver.setServers(['8.8.8.8', '8.8.4.4']);

const _lookup = dns.lookup.bind(dns);

dns.lookup = function patchedLookup(hostname, optionsOrCb, maybeCb) {
  const cb      = typeof optionsOrCb === 'function' ? optionsOrCb : maybeCb;
  const options = typeof optionsOrCb === 'object'   ? optionsOrCb : {};
  const family  = options.family;

  function tryResolve(type, fallback) {
    (type === 6 ? resolver.resolve6 : resolver.resolve4).call(resolver, hostname, (err, addrs) => {
      if (!err && addrs.length) return cb(null, addrs[0], type === 6 ? 6 : 4);
      fallback();
    });
  }

  if (family === 6) {
    tryResolve(6, () => _lookup(hostname, options, cb));
  } else if (family === 4) {
    tryResolve(4, () => _lookup(hostname, options, cb));
  } else {
    // Try IPv4 first, then IPv6, then OS fallback
    tryResolve(4, () => tryResolve(6, () => _lookup(hostname, options, cb)));
  }
};
