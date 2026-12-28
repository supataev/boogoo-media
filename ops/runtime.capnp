using Workerd = import "/workerd/workerd.capnp";
const config :Workerd.Config = (
 services=[(name="test",worker=(compatibilityDate="2026-11-29",
   modules=[(name="test.js",esModule=embed "runtime.js"),(name="room.js",esModule=embed "room.js"),(name="worker.js",esModule=embed "worker.js"),(name="stub.js",esModule=embed "runtime-stub.js")]))]
);
