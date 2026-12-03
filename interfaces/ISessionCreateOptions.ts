import { IEmulationOptions } from '@stag-org/unblocked-specification/plugin/IEmulationProfile';
import { IUnblockedPluginClass, PluginConfigs } from '@stag-org/unblocked-specification/plugin/IUnblockedPlugin';
import IUserProfile from './IUserProfile';
import ISessionOptions from './ISessionOptions';
import IScriptInvocationMeta from './IScriptInvocationMeta';

export default interface ISessionCreateOptions extends ISessionOptions, IEmulationOptions {
  sessionId?: string;
  sessionName?: string;
  sessionKeepAlive?: boolean;
  sessionPersistence?: boolean;
  sessionDbDirectory?: string;
  resumeSessionId?: string;
  resumeSessionStartLocation?: 'currentLocation' | 'sessionStart';
  replaySessionId?: string;
  mode?: 'development' | 'multiverse' | 'production' | 'timetravel' | 'browserless';
  userAgent?: string;
  scriptInvocationMeta?: IScriptInvocationMeta;
  userProfile?: IUserProfile;
  input?: any;

  dependencyMap?: { [clientPluginId: string]: string[] };
  corePluginPaths?: string[];
  showChrome?: boolean;
  showChromeAlive?: boolean;
  desktopConnectionId?: string;
  showChromeInteractions?: boolean;
  // Config use to configure all unblocked, and hero core plugins
  pluginConfigs?: PluginConfigs;
  unblockedPlugins?: IUnblockedPluginClass[];
}
