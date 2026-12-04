import { Database as SqliteDatabase } from 'better-sqlite3';
import SqliteTable from '@stag-org/commons/lib/SqliteTable';
import IViewport from '@stag-org/unblocked-specification/agent/browser/IViewport';

export default class TabsTable extends SqliteTable<ITabsRecord> {
  constructor(db: SqliteDatabase) {
    super(db, 'Tabs', [
      ['id', 'INTEGER'],
      ['parentId', 'INTEGER'],
      ['pageTargetId', 'TEXT'],
      ['devtoolsSessionId', 'TEXT'],
      ['viewportWidth', 'INTEGER'],
      ['viewportHeight', 'INTEGER'],
      ['browserPositionX', 'INTEGER'],
      ['browserPositionY', 'INTEGER'],
      ['createdTime', 'DATETIME'],
    ]);
  }

  public insert(
    tabId: number,
    pageId: string,
    devtoolsSessionId: string,
    viewPort: IViewport,
    parentTabId?: number,
  ): void {
    return this.queuePendingInsert([
      tabId,
      parentTabId,
      pageId,
      devtoolsSessionId,
      viewPort.width,
      viewPort.height,
      viewPort.positionX,
      viewPort.positionY,
      Date.now(),
    ]);
  }
}

export interface ITabsRecord {
  id: number;
  parentId: number | null;
  pageTargetId: string;
  devtoolsSessionId: string;
  viewportWidth: number;
  viewportHeight: number;
  browserPositionX: number;
  browserPositionY: number;
  createdTime: number;
}
