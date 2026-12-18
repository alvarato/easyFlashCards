export interface CardObjet {
  front: string;
  back: string;
}
export interface ObjetcIdValue {
  id: string | number;
  value: string;
}
export interface alertListItemButton {
  title: string;
  text?: string;
}
export interface OptionSelect {
  label: string;
  value: string | number;
}

export type Book = {
  id: number;
  title: string;
  createdAt: string;
  lastPage: number;
};