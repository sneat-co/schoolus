# Schoolus backend

This directory owns Schoolus's HTTP API, application facades, persistence
schema, data-access helpers, and domain constants.

`github.com/sneat-co/sneat-go` is only the composition root: it registers the
routes exported here and selects host configuration. This backend must not
import Sneat-Go, bot frameworks, or another extension's concrete backend.
Cross-extension behaviour belongs behind shared extension contracts or
Schoolus-owned ports, with concrete bindings supplied by the host.
