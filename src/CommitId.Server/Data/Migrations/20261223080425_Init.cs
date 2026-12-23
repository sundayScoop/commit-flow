using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CommitId.Server.Data.Migrations
{
    /// <inheritdoc />
    public partial class Init : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "repos",
                columns: table => new
                {
                    Id = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    Name = table.Column<string>(type: "TEXT", nullable: false),
                    Url = table.Column<string>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_repos", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "TriggerFlows",
                columns: table => new
                {
                    Id = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    RoleOwner = table.Column<string>(type: "TEXT", nullable: false),
                    Action = table.Column<string>(type: "TEXT", nullable: false),
                    Data = table.Column<string>(type: "TEXT", nullable: false),
                    Status = table.Column<string>(type: "TEXT", nullable: false),
                    AddedBy = table.Column<string>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TriggerFlows", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_repos_Name",
                table: "repos",
                column: "Name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_TriggerFlows_RoleOwner_Action",
                table: "TriggerFlows",
                columns: new[] { "RoleOwner", "Action" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "repos");

            migrationBuilder.DropTable(
                name: "TriggerFlows");
        }
    }
}
