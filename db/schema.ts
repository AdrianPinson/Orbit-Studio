import {sqliteTable, text, integer} from "drizzle-orm/sqlite-core";
export const workspace = sqliteTable("workspace", {
 owner:text("owner").primaryKey(),
 revision:integer("revision").notNull(),
 body:text("body").notNull(),
 updated:integer("updated").notNull()
});
export const mail = sqliteTable("application_mail", {
 id:text("id").primaryKey(), company:text("company").notNull(), role:text("role").notNull(),
 stage:text("stage").notNull(), applied:text("applied").notNull(), updated:text("updated").notNull(), source:text("source").notNull()
})
export const discovery=sqliteTable("discovery",{id:text("id").primaryKey(), payload:text("payload").notNull()})
export const coaching=sqliteTable("coaching",{id:text("id").primaryKey(), owner:text("owner").notNull(), created:integer("created").notNull(), request:text("request").notNull(), result:text("result")})
