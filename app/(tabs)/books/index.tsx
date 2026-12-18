import { alertListItemButton, Book } from "@/components/Clases";
import { deleteBook, getBooks } from "@/components/db/booksDB";
// import { Book, deleteBook, getBooks } from "@/components/db/booksDB";
import CustomButton from "@/components/shared/utils/CustomButton";
import { CustomListItem } from "@/components/shared/utils/CustomListItem";
import CustomSearchBar from "@/components/shared/utils/CustomSearchBar";
import { globalStyles } from "@/styles/Styles";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, View } from "react-native";

export type BookItem = {
  id: number;
  value: string;
  book: Book;
};

function toBookItem(book: Book): BookItem {
  return {
    id: book.id,
    value: book.title,
    book,
  };
}

export default function BooksScreen() {
  const { t } = useTranslation();
  const [books, setBooks] = useState<BookItem[]>([]);
  const [filteredBooks, setFilteredBooks] = useState<BookItem[]>([]);
  const router = useRouter();

  const loadBooks = useCallback(() => {
    const allBooks = getBooks().map(toBookItem);
    setBooks(allBooks);
    setFilteredBooks(allBooks);
  }, []);

  const onDeleteAlert: alertListItemButton = {
    title: t("books.askDeleteBook"),
  };

  useFocusEffect(
    useCallback(() => {
      loadBooks();
    }, [loadBooks]),
  );

  const handleOpen = (item: BookItem) => {
     router.push(`/books/${item.id}`);
  };

  const handleEdit = (item: BookItem) => {
    // router.push({
    //   pathname: "/book/edit",
    //   params: { id: item.id, bookName: item.value },
    // });
  };

  const handleDelete = (item: BookItem) => {
    deleteBook(item.id);
    loadBooks();
  };

  const handleShare = (item: BookItem) => {
    // router.push({
    //   pathname: "/book/share",
    //   params: { id: item.id, bookName: item.value },
    // });
  };

  return (
    <View style={globalStyles.container}>
      <CustomSearchBar
        items={books}
        searchKeys={["value"]}
        onResults={setFilteredBooks}
        placeholder={t("general.searchPlaceholder")}
      />
      <ScrollView>
        <CustomListItem
          items={filteredBooks}
          onOpen={handleOpen}
          //onEdit={handleEdit}
          onDelete={handleDelete}
          onShare={handleShare}
          alertOnDelete={onDeleteAlert}
          emptyMessage={t("books.emptyBooks")}
        />
      </ScrollView>
      <CustomButton
        text={t("books.newBook.new")}
        onPress={() => router.push("/books/newBook")}
      />
    </View>
  );
}