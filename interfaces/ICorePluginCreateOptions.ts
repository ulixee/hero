import { IBoundLog } from '@stag-org/commons/interfaces/ILog';
import IEmulationProfile from '@stag-org/unblocked-specification/plugin/IEmulationProfile';
import { PluginCustomConfig } from '@stag-org/unblocked-specification/plugin/IUnblockedPlugin';
import ICorePlugins from './ICorePlugins';
import { ISessionSummary } from './ICorePlugin';

export default interface ICorePluginCreateOptions<C extends object = any> {
  emulationProfile: IEmulationProfile;
  corePlugins: ICorePlugins;
  sessionSummary: ISessionSummary;
  logger: IBoundLog;
  customConfig?: PluginCustomConfig<C>
}
