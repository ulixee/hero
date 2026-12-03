import { IPluginType } from '@stag-org/hero-interfaces/IPluginTypes';
import { IPluginClass } from '@stag-org/hero-interfaces/IPlugin';

export default function filterPlugins<T = IPluginClass>(
  Plugins: IPluginClass[],
  pluginType: IPluginType,
): T[] {
  return Plugins.filter(x => x.type === pluginType) as unknown as T[];
}
