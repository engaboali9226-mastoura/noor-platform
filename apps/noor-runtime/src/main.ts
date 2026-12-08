import {
  createPrivilegedPlatformRuntimeHost,
} from "./privileged-platform-runtime-host.js";

import {
  createPrivilegedTransportRuntime,
} from "./privileged-transport-runtime.js";

import {
  readNoorProductionRuntimeConfigurationFromEnvironment,
} from "./runtime-environment.js";

import {
  readNoorRuntimeHttpConfigurationFromEnvironment,
} from "./runtime-http-environment.js";

async function run():
Promise<void> {
  let runtime:
    ReturnType<
      typeof createPrivilegedTransportRuntime
    >
    | undefined;

  let r386Composition:
    {
      close(): Promise<void>;
      options: NonNullable<
        Parameters<typeof createPrivilegedPlatformRuntimeHost>[1]
      >;
    }
    | undefined;

  let shutdownRequest:
    Promise<void> | undefined;

  const removeSignalHandlers =
    () => {
      process.off(
        "SIGINT",
        onSigint,
      );

      process.off(
        "SIGTERM",
        onSigterm,
      );
    };

  const requestShutdown =
    (): Promise<void> => {
      if (shutdownRequest) {
        return shutdownRequest;
      }

      removeSignalHandlers();

      const request =
        (async () => {
          if (runtime) {
            try {
              await runtime.shutdown();
            } catch {
              process.exitCode = 1;
            }
          }

          if (r386Composition) {
            try {
              await r386Composition.close();
            } catch {
              process.exitCode = 1;
            }
          }
        })();

      shutdownRequest =
        request;

      return request;
    };

  const onSigint =
    () => {
      void requestShutdown();
    };

  const onSigterm =
    () => {
      void requestShutdown();
    };

  try {
    const httpConfiguration =
      readNoorRuntimeHttpConfigurationFromEnvironment();

    const privilegedConfiguration =
      readNoorProductionRuntimeConfigurationFromEnvironment();

    // @ts-ignore -- this server-only MJS composition is shipped in the repository.
    const { createR386HostedComposition } =
      await import("../../../tools/data-foundation/r386/r386-hosted-composition.mjs");

    r386Composition =
      await createR386HostedComposition(process.env);

    const host =
      createPrivilegedPlatformRuntimeHost(
        privilegedConfiguration,
        r386Composition?.options,
      );

    runtime =
      createPrivilegedTransportRuntime({
        host,
        httpConfiguration,
      });

    process.once(
      "SIGINT",
      onSigint,
    );

    process.once(
      "SIGTERM",
      onSigterm,
    );

    await runtime.start();
  } catch {
    process.exitCode =
      1;

    await requestShutdown();
  }
}

void run();
