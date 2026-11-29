namespace TanuloPortal.Models
{
    /// <summary>Egy tanulási feladat. Minden feladat egy felhasználóhoz tartozik.</summary>
    public class TaskItem
    {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;

        /// <summary>planned | in-progress | completed</summary>
        public string Status { get; set; } = "planned";

        /// <summary>Low | Normal | High</summary>
        public string Priority { get; set; } = "Normal";

        /// <summary>Határidő (opcionális).</summary>
        public DateTime? DueDate { get; set; }

        /// <summary>A feladat tulajdonosa (User.Id).</summary>
        public int UserId { get; set; }
    }
}
