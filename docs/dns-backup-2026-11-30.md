# boogoo.media DNS before the move (from dns1.registrar-servers.com, 2026-11-30)

SOA serial 1793659555. Nameservers dns1/dns2.registrar-servers.com (Namecheap BasicDNS).

| Name | Type | Value | After the move |
|---|---|---|---|
| @ | MX | 10 mx1.privateemail.com | keep, DNS only |
| @ | MX | 10 mx2.privateemail.com | keep, DNS only |
| @ | TXT | v=spf1 include:spf.privateemail.com ~all | keep |
| mail | CNAME | privateemail.com | keep, DNS only (grey cloud) |
| autodiscover | CNAME | privateemail.com | keep, DNS only |
| autoconfig | CNAME | privateemail.com | keep, DNS only |
| _autodiscover._tcp | SRV | 0 0 443 privateemail.com | keep |
| @ | A | 162.255.119.178 | delete (Namecheap parking) |
| www | CNAME | parkingpage.namecheap.com | delete (parking) |

No DKIM (default._domainkey) and no DMARC existed. To roll back: switch the Namecheap nameservers to "Namecheap BasicDNS" and recreate these records if they are gone.
