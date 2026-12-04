import type { Item } from "../../shared/types";
import { ITEM_CATEGORIES, type ItemCategory } from "../../shared/categories";
import { ItemCard } from "./ItemCards";
interface Props {
  active: boolean;
  items: Item[];
  search: string;
  category: "" | ItemCategory;
  from: string;
  to: string;
  onSearch: (value: string) => void;
  onCategory: (value: "" | ItemCategory) => void;
  onFrom: (value: string) => void;
  onTo: (value: string) => void;
  onOpen: (id: string) => void;
}
export function BrowsePanel({
  active,
  items,
  search,
  category,
  from,
  to,
  onSearch,
  onCategory,
  onFrom,
  onTo,
  onOpen,
}: Props) {
  return (
    <section className={"panel" + (active ? " active" : "")} id="panel-browse">
      <div className="panel-head">
        <h1>看看捡到的东西</h1>
        <p>
          这里是已经公开的招领。可按常用分类筛选，也可搜关键词或按日期找。分类由系统自动判断。
        </p>
      </div>
      <div className="category-chips" id="categoryChips" role="tablist" aria-label="物品分类">
        <button
          type="button"
          className={"chip" + (category === "" ? " active" : "")}
          onClick={() => onCategory("")}
        >
          全部
        </button>
        {ITEM_CATEGORIES.map((name) => (
          <button
            type="button"
            key={name}
            className={"chip" + (category === name ? " active" : "")}
            onClick={() => onCategory(name)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="toolbar">
        <label className="field grow">
          <span>关键词搜索</span>
          <input
            type="search"
            id="searchInput"
            placeholder="描述、地点或联系方式"
            value={search}
            onChange={(e) => onSearch(e.currentTarget.value)}
          />
        </label>
        <label className="field">
          <span>起始日期</span>
          <input
            type="date"
            id="dateFrom"
            value={from}
            onChange={(e) => onFrom(e.currentTarget.value)}
          />
        </label>
        <label className="field">
          <span>结束日期</span>
          <input
            type="date"
            id="dateTo"
            value={to}
            onChange={(e) => onTo(e.currentTarget.value)}
          />
        </label>
        <button
          type="button"
          className="btn btn-ghost"
          id="clearFilters"
          onClick={() => {
            onSearch("");
            onCategory("");
            onFrom("");
            onTo("");
          }}
        >
          清空筛选
        </button>
        <span className="count" id="itemCount">{`共 ${items.length} 件`}</span>
      </div>
      <div className="items-grid" id="itemsGrid">
        {items.map((item) => (
          <ItemCard key={item.id} item={item} onOpen={onOpen} />
        ))}
      </div>
      <div className="empty" id="emptyState" hidden={items.length > 0}>
        还没有符合条件的物品。
      </div>
    </section>
  );
}
