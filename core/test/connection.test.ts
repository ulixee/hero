import { Hero, Helpers } from '@ulixee/hero-testing';
import Log from '@stag-org/commons/lib/Logger';
import DefaultBrowserEmulator from '@stag-org/default-browser-emulator';
import { DependenciesMissingError } from '@ulixee/chrome-app/lib/DependenciesMissingError';
import ChromeApp from '@ulixee/chrome-app/index';
import BrowserEngine from '@stag-org/default-browser-emulator/lib/BrowserEngine';
import Core from '..';

const validate = jest.spyOn(BrowserEngine.prototype, 'verifyLaunchable');
// TODO figure out why monorepo broke logging magic, and test if it doesnt
// break external logic. (Probably due to the way we change proto dynamically
// and import order now changed
const { log } = Log(module);
const logError = jest.spyOn(Object.getPrototypeOf(log), 'error');

afterAll(Helpers.afterAll);
afterEach(Helpers.afterEach);

describe('basic connection tests', () => {
  it('should throw an error informing how to install dependencies', async () => {
    class CustomEmulator extends DefaultBrowserEmulator {
      public static override id = 'emulate-test';
      public override onNewBrowser() {
        // don't change launch args so it doesn't reuse a previous one
      }
    }
    Core.defaultUnblockedPlugins = [CustomEmulator];

    logError.mockClear();
    validate.mockClear();
    validate.mockRejectedValueOnce(
      new DependenciesMissingError(
        `You can resolve this by running the apt dependency installer at:${ChromeApp.aptScriptPath}`,
        'Chrome',
        ['libnacl'],
      ),
    );

    logError.mockImplementationOnce(() => null /* no op*/);

    const hero1 = new Hero();
    Helpers.needsClosing.push(hero1);

    await expect(hero1.connect()).rejects.toThrow('Ulixee Cloud failed to launch Chrome');
    expect(logError).toHaveBeenCalledTimes(1);
    const error = String((logError.mock.calls[0][1] as any).error);
    expect(error).toMatch('DependenciesMissingError');
    expect(error).toMatch('You can resolve this by running');
    expect(validate).toHaveBeenCalledTimes(1);
  });
});
