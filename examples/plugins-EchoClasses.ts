// eslint-disable-next-line max-classes-per-file
import type Hero from '@stag-org/hero';
import type Tab from '@stag-org/hero/lib/Tab';
import { ClientPlugin, CorePlugin } from '@stag-org/hero-plugin-utils';
import { IOnClientCommandMeta } from '@stag-org/hero-interfaces/ICorePlugin';
import { ISendToCoreFn } from '@stag-org/hero-interfaces/IClientPlugin';

export class EchoClientPlugin extends ClientPlugin {
  static override readonly id = 'echo-plugin';
  static coreDependencyIds = [EchoClientPlugin.id];

  public onHero(hero: Hero, sendToCore: ISendToCoreFn): void {
    hero.echo = (echo1: string, echo2: number, ...echoAny: any[]) => {
      return this.echo(sendToCore, echo1, echo2, ...echoAny);
    };
  }

  public onTab(hero: Hero, tab: Tab, sendToCore: ISendToCoreFn): void {
    tab.echo = (echo1: string, echo2: number, ...echoAny: any[]) => {
      return this.echo(sendToCore, echo1, echo2, ...echoAny);
    };
  }

  private async echo(
    sendToCore: ISendToCoreFn,
    echo1: string,
    echo2: number,
    ...echoAny: any[]
  ): Promise<[string, number, ...any[]]> {
    return await sendToCore(EchoClientPlugin.id, echo1, echo2, ...echoAny);
  }
}

export class EchoCorePlugin extends CorePlugin {
  static override readonly id = 'echo-plugin';

  public onClientCommand(
    { page }: IOnClientCommandMeta,
    echo1: string,
    echo2: number,
    ...echoAny: any[]
  ): Promise<any> {
    return Promise.resolve([echo1, echo2, ...echoAny]);
  }
}

type EchoPluginAdditions = {
  echo(echo1: string, echo2: number, ...echoAny: any[]): Promise<[string, number, ...any[]]>;
};

declare module '@stag-org/hero/lib/extendables' {
  interface Hero extends EchoPluginAdditions {} // eslint-disable-line @typescript-eslint/no-shadow
  interface Tab extends EchoPluginAdditions {} // eslint-disable-line @typescript-eslint/no-shadow
}
