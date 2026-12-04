import { IBoundLog } from '@stag-org/commons/interfaces/ILog';
import ICorePlugin, {
  CorePluginClassDecorator,
  ICorePluginClass,
  ISessionSummary,
} from '@stag-org/hero-interfaces/ICorePlugin';
import { PluginTypes } from '@stag-org/hero-interfaces/IPluginTypes';
import ICorePluginCreateOptions from '@stag-org/hero-interfaces/ICorePluginCreateOptions';
import IBrowserEngine from '@stag-org/unblocked-specification/agent/browser/IBrowserEngine';
import ICorePlugins from '@stag-org/hero-interfaces/ICorePlugins';

@CorePluginClassDecorator
export default class CorePlugin implements ICorePlugin {
  public static id: string;
  public static type = PluginTypes.CorePlugin;

  public readonly id: string;
  public readonly sessionSummary: ISessionSummary;

  protected readonly browserEngine: IBrowserEngine;
  protected readonly plugins: ICorePlugins;
  protected readonly logger: IBoundLog;

  constructor({ emulationProfile, corePlugins, logger, sessionSummary }: ICorePluginCreateOptions) {
    this.id = (this.constructor as ICorePluginClass).id;
    this.browserEngine = emulationProfile.browserEngine;
    this.plugins = corePlugins;
    this.logger = logger;
    this.sessionSummary = sessionSummary ?? { id: undefined, options: {} };
  }
}
