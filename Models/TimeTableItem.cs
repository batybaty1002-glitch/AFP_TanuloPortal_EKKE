namespace TanuloPortal.Models
{
    /// <summary>Egy órarendi elem (óra). Minden elem egy felhasználóhoz tartozik.</summary>
    public class TimeTableItem
    {
        public int Id { get; set; }

        public string SubjectName { get; set; } = string.Empty;

        /// <summary>1 = Hétfő ... 7 = Vasárnap</summary>
        public int DayOfWeek { get; set; }

        /// <summary>ÓÓ:PP formátum, pl. 08:00</summary>
        public string StartTime { get; set; } = string.Empty;

        /// <summary>ÓÓ:PP formátum, pl. 09:40</summary>
        public string EndTime { get; set; } = string.Empty;

        public string? Room { get; set; }

        public string? Teacher { get; set; }

        public string Color { get; set; } = "#6366F1";

        /// <summary>Az elem tulajdonosa (User.Id).</summary>
        public int UserId { get; set; }
    }
}
